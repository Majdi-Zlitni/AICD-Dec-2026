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
10. Frontend only: do not change the backend, API, database schema, package
    manifests, or lockfiles.

## Roles and workflow

- demo-developer owns TaskTracker\TaskTracker.Ui\src\App.jsx and
  TaskTracker\TaskTracker.Ui\src\components\TaskList.jsx.
- demo-qa owns only
  TaskTracker\TaskTracker.E2E.Tests\demo\task-priority-filter.spec.ts.
- demo-reviewer reviews the actual diff and results without editing source
  files and writes a self-contained HTML report to
  `TaskTracker\TestResult\priority-filter-review.html` relative to the
  repository root, creating `TestResult` if needed. The report is ignored by
  Git and is the only file the reviewer may create or edit.
- Developer and QA may work in parallel. QA prepares the test while the
  developer implements; after the developer reports the implementation ready,
  QA owns setup and execution of the headed test. Review follows the test
  result or a documented test blocker. The reviewer reports filtering insights,
  observed test results, substantiated findings, and unverified behavior; it
  returns the HTML report path to the orchestrator. If its active tools cannot
  write the artifact, it returns complete HTML and the orchestrator creates
  `TestResult` if needed, saves the report there, and verifies it.

## UI test, setup, and safety

Write one headed Chromium UI test against the TaskTracker development app.
Reuse the committed spec. Create tasks through the UI with distinct uniquely
named titles and distinct notes, covering Low, Medium, High, and Critical
priorities. Record their IDs and clean up only those IDs even after a failure;
report any cleanup failure. Never reset the database, delete other tasks, use
resetDbViaApi, or mock the API.
Wait for the tasks request and loaded UI before interacting. Use short
deliberate pauses after task creation, filter assertions, return to All and
reload so each step is visible; use network and UI conditions for readiness,
not the pauses. Set a test timeout that accommodates the paced demonstration.

Verify the ordered options and default, filter the test's own tasks by
priority, return to All, check that reload resets the filter, and verify
filter changes make no tasks API request. Browser requests use Vite's
`/api/tasks` proxy on the UI origin; monitor that origin and path. Use
`API_BASE_URL` only for direct cleanup. Other database tasks may exist; do not
assume the database is empty. Do not weaken assertions.

Before running, inspect both configured app ports. The Playwright
configuration reuses available servers in local non-CI runs and starts a
configured API or UI server when its URL is unavailable. For an existing
service, verify that the API root identifies TaskTracker and the UI has the
`Task Tracker` page title. If a service is absent and its port is free, let
Playwright start it. If a target port is occupied by a non-TaskTracker service,
or its identity is unclear, stop and report the blocker; never kill, stop,
restart, or rebind an existing process. Playwright may manage only API/UI
processes it starts itself. For a reused UI, also verify that its process
serves this worktree rather than another checkout; if that cannot be verified
or differs, report the blocker rather than testing stale code.

The E2E API profile uses the isolated PostgreSQL service from
`docker-compose.e2e.yml` on port 5433; the development database on port 5432
is not a substitute. Reuse an already-running E2E database. If the E2E
container is absent or stopped and port 5433 is free, start only
`tasktracker-db-e2e` with
`docker compose -f docker-compose.e2e.yml up -d --wait tasktracker-db-e2e`.
If port 5433 belongs to another service, stop and report the blocker; never
stop or reconfigure it. Wait for `pg_isready` and apply migrations through the
E2E launch profile before Playwright starts the API. Stop the E2E database
after the test attempt only if this run started it, including after setup or
test failure; never run `docker compose down`.
Do not modify appsettings files.

If `node_modules` is missing, restore the locked dependencies with `npm ci` in
`TaskTracker.Ui` and `TaskTracker.E2E.Tests`; do not change package manifests
or lockfiles. If Chromium is missing, install only Chromium with
`npx playwright install chromium`.

Run only
`npx playwright test --config playwright.demo.config.ts task-priority-filter.spec.ts --project=chromium --headed`
from `TaskTracker.E2E.Tests`, not the full suite. The dedicated config isolates
this feature-dependent spec from the normal E2E suite, which must work before
the filter is implemented. Do not commit, push, create branches, or open a
pull request.

## Preparing a repeat demo

The reusable agents, this contract, and the spec must be committed on the
baseline branch before resetting; the generated filter implementation must
remain outside that baseline. Before resetting, inspect `git status --short` and
`git log -1 --oneline`. Back up any work you want to keep. From this worktree,
`git reset --hard` resets tracked files to the current HEAD and permanently
discards their uncommitted changes. Do not reset to a revision that lacks the
prepared demo assets. Do not use `git clean`; a hard reset
does not remove untracked or ignored files. An old ignored `TestResult` report
may remain and is not evidence of the next run.

After confirming the current HEAD contains the prepared assets, reset only when
ready to discard tracked changes, then rerun the original multi-agent prompt.
Review the newly generated report at
`TaskTracker\TestResult\priority-filter-review.html` after that run.