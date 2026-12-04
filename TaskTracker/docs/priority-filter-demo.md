# Priority filter demo contract

## Feature

1. Add a dropdown labeled "Filter by priority" above the task list, with
   options in order: All, Low, Medium, High, Critical.
2. Default to All and show every task in its existing order.
3. Filter immediately from React state: no Apply button, reload, or API call.
4. Match priorities exactly and include Active and Completed tasks.
5. Returning to All restores every task; never mutate the canonical task array.
6. Preserve selection through create, edit, complete, reopen, priority change,
   and delete. After a successful priority change, a nonmatching task disappears.
7. Page reload resets the selection to All. Do not persist it in the URL or
   localStorage.
8. For a non-All selection with no matches show "No tasks match this priority."
   With an empty database and All show "No tasks yet." Keep the filter visible.
9. Preserve existing behavior, accessibility, and styling.
10. Frontend only: do not change backend, API, database schema, or packages.

## Roles and workflow

- demo-developer owns TaskTracker\TaskTracker.Ui\src\App.jsx and
  TaskTracker\TaskTracker.Ui\src\components\TaskList.jsx.
- demo-qa owns only
  TaskTracker\TaskTracker.E2E.Tests\tests\task-priority-filter.spec.ts.
- demo-reviewer is read-only and reviews the actual diff and results.
- Developer and QA may work in parallel, but QA runs the test only after
  the implementation is ready. Review follows the test.

## UI test and safety

Write one headed Chromium UI test against the running development app.
Create uniquely named tasks through the UI, record their IDs, and clean up
only those IDs even after a failure; report any cleanup failure. Never reset
the database, delete other tasks, use resetDbViaApi, or mock the API.

Verify the ordered options and default, filter the test's own tasks by
priority, return to All, check that reload resets the filter, and verify
filter changes make no tasks API request. Other database tasks may exist;
do not assume the database is empty. Do not weaken assertions.

The development API, UI, and PostgreSQL are already running. Do not start,
stop, or restart them. Do not modify appsettings files or install packages.
Run only the single UI spec, not the full suite. Do not commit, push, create
branches, or open a pull request.