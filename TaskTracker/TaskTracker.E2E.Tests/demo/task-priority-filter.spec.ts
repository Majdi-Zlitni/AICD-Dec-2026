import { test, expect, type Response } from "@playwright/test";
import { deleteTaskViaApi } from "../helpers/tasks-api";

test("demonstrates priority filtering without API requests and resets to All after reload", async ({ page, request }) => {
  test.setTimeout(90_000);
  const demoPauseMs = 1_200;
  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const tasksToCreate = [
    { title: `Organize reference material ${uniqueId}`, notes: "Sort the project notes for the next planning session.", priority: "Low" },
    { title: `Prepare weekly status ${uniqueId}`, notes: "Summarize progress and upcoming milestones.", priority: "Medium" },
    { title: `Resolve deployment issue ${uniqueId}`, notes: "Investigate the failed deployment before the next release.", priority: "High" },
    { title: `Restore production service ${uniqueId}`, notes: "Coordinate the immediate service recovery response.", priority: "Critical" },
  ];
  const createdTaskIds: string[] = [];
  const taskIdsByTitle = new Map<string, string>();
  const uiBaseUrl = new URL(process.env.UI_BASE_URL ?? "http://localhost:5173");
  let taskApiRequestCount = 0;

  const isTasksResponse = (response: Response) => {
    const url = new URL(response.url());
    return url.origin === uiBaseUrl.origin && url.pathname === "/api/tasks" && response.request().method() === "GET";
  };

  page.on("request", (pageRequest) => {
    const requestUrl = new URL(pageRequest.url());

    if (
      requestUrl.origin === uiBaseUrl.origin &&
      (requestUrl.pathname === "/api/tasks" || requestUrl.pathname.startsWith("/api/tasks/"))
    ) {
      taskApiRequestCount += 1;
    }
  });

  try {
    const initialTasksResponse = page.waitForResponse(isTasksResponse);
    await page.goto("/");
    expect((await initialTasksResponse).ok()).toBeTruthy();

    const priorityFilter = page.getByRole("combobox", { name: "Filter by priority" });
    await expect(priorityFilter.locator("option")).toHaveText(["All", "Low", "Medium", "High", "Critical"]);
    await expect(priorityFilter.locator("option:checked")).toHaveText("All");
    await page.waitForTimeout(demoPauseMs);

    const createForm = page.locator("form");
    for (const task of tasksToCreate) {
      await createForm.getByRole("textbox", { name: "Title" }).fill(task.title);
      await createForm.getByRole("textbox", { name: "Notes" }).fill(task.notes);
      await createForm.getByRole("combobox", { name: "Priority" }).selectOption(task.priority);

      const createResponsePromise = page.waitForResponse(
        (response) =>
          response.url().includes("/tasks") &&
          response.request().method() === "POST" &&
          response.status() === 201,
      );
      await createForm.getByRole("button", { name: "Create Task" }).click();

      const createdTask = await (await createResponsePromise).json();
      createdTaskIds.push(createdTask.id);
      taskIdsByTitle.set(task.title, createdTask.id);

      await expect(page.getByTestId(`task-item-${createdTask.id}`)).toBeVisible();
      await expect(page.getByTestId(`task-item-${createdTask.id}`)).toContainText(task.notes);
      await page.waitForTimeout(demoPauseMs);
    }

    const completedTask = tasksToCreate.find((task) => task.priority === "Critical")!;
    const completedTaskId = taskIdsByTitle.get(completedTask.title)!;
    const completedTaskItem = page.getByTestId(`task-item-${completedTaskId}`);
    const completeResponsePromise = page.waitForResponse(
      (response) =>
        response.url().includes(`/tasks/${completedTaskId}/complete`) &&
        response.request().method() === "POST" &&
        response.status() === 200,
    );
    const refreshedTasksPromise = page.waitForResponse(
      (response) =>
        new URL(response.url()).origin === uiBaseUrl.origin &&
        new URL(response.url()).pathname === "/api/tasks" &&
        response.request().method() === "GET" &&
        response.status() === 200,
    );
    await completedTaskItem.getByRole("button", { name: "Complete" }).click();
    await Promise.all([completeResponsePromise, refreshedTasksPromise]);
    await expect(completedTaskItem).toContainText("Status: Completed");
    await page.waitForTimeout(demoPauseMs);

    // Ignore task requests required for initial loading, creation, and completion.
    taskApiRequestCount = 0;

    for (const selectedPriority of ["Low", "Medium", "High", "Critical"]) {
      const requestCountBeforeFilter = taskApiRequestCount;
      await priorityFilter.selectOption({ label: selectedPriority });

      for (const task of tasksToCreate) {
        const taskItem = page.getByTestId(`task-item-${taskIdsByTitle.get(task.title)!}`);

        if (task.priority === selectedPriority) {
          await expect(taskItem).toBeVisible();
        } else {
          await expect(taskItem).toHaveCount(0);
        }
      }

      if (selectedPriority === "Critical") {
        await expect(completedTaskItem).toContainText("Status: Completed");
      }
      await page.waitForTimeout(demoPauseMs);
      expect(taskApiRequestCount).toBe(requestCountBeforeFilter);
    }

    const requestCountBeforeAll = taskApiRequestCount;
    await priorityFilter.selectOption({ label: "All" });
    for (const task of tasksToCreate) {
      await expect(page.getByTestId(`task-item-${taskIdsByTitle.get(task.title)!}`)).toBeVisible();
    }
    await page.waitForTimeout(demoPauseMs);
    expect(taskApiRequestCount).toBe(requestCountBeforeAll);

    const requestCountBeforeHigh = taskApiRequestCount;
    await priorityFilter.selectOption({ label: "High" });
    await expect(priorityFilter.locator("option:checked")).toHaveText("High");
    await expect(page.getByTestId(`task-item-${taskIdsByTitle.get(tasksToCreate[2].title)!}`)).toBeVisible();
    await page.waitForTimeout(demoPauseMs);
    expect(taskApiRequestCount).toBe(requestCountBeforeHigh);

    const reloadedTasksResponse = page.waitForResponse(isTasksResponse);
    await page.reload();
    expect((await reloadedTasksResponse).ok()).toBeTruthy();
    const reloadedPriorityFilter = page.getByRole("combobox", { name: "Filter by priority" });
    await expect(reloadedPriorityFilter.locator("option:checked")).toHaveText("All");
    for (const task of tasksToCreate) {
      await expect(page.getByTestId(`task-item-${taskIdsByTitle.get(task.title)!}`)).toBeVisible();
    }
    await page.waitForTimeout(demoPauseMs);
  } finally {
    const cleanupFailures: string[] = [];

    for (const taskId of createdTaskIds) {
      try {
        await deleteTaskViaApi(request, taskId);
      } catch (error) {
        cleanupFailures.push(`${taskId}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    if (cleanupFailures.length > 0) {
      const message = `Failed to clean up test-created task(s): ${cleanupFailures.join("; ")}`;
      console.error(message);
      throw new Error(message);
    }
  }
});
