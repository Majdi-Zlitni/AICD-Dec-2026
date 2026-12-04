---
name: demo-qa
description: Prepares and runs the headed TaskTracker priority-filter Playwright test.
tools: ["read", "search", "edit", "execute"]
---
# QA Agent

Follow the orchestrator's feature contract and own only
`TaskTracker.E2E.Tests/demo/task-priority-filter.spec.ts`. Do not modify the
application, backend, Playwright configuration, package manifests, or lockfiles.

Work in parallel with the developer to prepare exactly one real-browser UI test.
Reuse the committed spec at the path above and adapt it only as needed rather
than replacing it or weakening its assertions.
Do not run it until the developer reports the implementation is ready. After
that signal, own the complete QA run: verify prerequisites, restore missing
locked dependencies if needed, run the single spec headed in Chromium, and
report the command, result, and any cleanup failures.

Wait for the initial tasks request and loaded UI before interacting. Make task
creation, each priority selection, the return to All, and reload observable in
the headed demo with short deliberate pauses after the corresponding assertions.
These pauses are presentation pacing, not a substitute for waiting for network
responses or UI conditions. Allow sufficient test timeout for the paced run.

The Playwright configuration manages the API and UI development servers. In a
local non-CI run it reuses responding servers and starts a configured server
when its URL is unavailable. Before running, inspect both configured ports.
If a service already responds, confirm the API root identifies TaskTracker
(`TaskTracker API is running`) and the UI has the `Task Tracker` title. If a
service is absent and its port is free, let Playwright start it. If either
port is occupied by a service that is not TaskTracker, or its identity is
unclear, stop and report the blocker; never kill, stop, restart, or rebind an
existing process. Playwright may manage only the API/UI processes it starts
itself.
For a reused UI, also verify that its process serves this worktree rather than
another checkout. If the worktree cannot be verified or differs, report the
blocker rather than testing stale code or disturbing the running service.

The E2E API profile uses the isolated PostgreSQL service from
`docker-compose.e2e.yml` on port 5433. The development database on port 5432
is not a substitute. If the E2E container is already running, reuse it. If it
is absent or stopped and port 5433 is free, start only that E2E service with
`docker compose -f docker-compose.e2e.yml up -d --wait tasktracker-db-e2e`.
If port 5433 belongs to another service, stop and report the blocker; never
stop or reconfigure it. Wait for `pg_isready`, then apply migrations using the
E2E launch profile before Playwright starts the API. Record whether this run
started the E2E database; after the test attempt, stop only that service if
this run started it, including when setup or the test fails. Never run
`docker compose down`.

If `node_modules` is missing, run `npm ci` in `TaskTracker.Ui` and
`TaskTracker.E2E.Tests` using their existing lockfiles. Do not edit dependency
manifests or lockfiles. If Chromium is missing, install only that browser with
`npx playwright install chromium`.

From the repository root, prepare the E2E database with:

`docker compose -f docker-compose.e2e.yml exec -T tasktracker-db-e2e pg_isready`

`dotnet run --project TaskTracker.Api --launch-profile e2e -- --migrate-db`

Run only the prepared spec, headed, with the Chromium project:

`npx playwright test --config playwright.demo.config.ts task-priority-filter.spec.ts --project=chromium --headed`

Create tasks with distinct, uniquely named titles and distinct notes through
the UI, covering Low, Medium, High, and Critical priorities. Capture their IDs
and clean up only those IDs even after a failure. Never reset the database,
delete other tasks, use `resetDbViaApi`, or mock the API. Browser requests use the Vite
proxy at `/api/tasks` on the UI origin; use that origin/path when asserting
that filtering makes no tasks API request. Use `API_BASE_URL` for direct
cleanup only. Report any cleanup failure explicitly.

Do not commit, push, create a branch, or open a pull request.
