#!/usr/bin/env python3
"""Static regression checks for the OMNIX Phase 1 Agent Workspace foundation."""
from pathlib import Path

html = Path("agent.html").read_text(encoding="utf-8")
index = Path("index.html").read_text(encoding="utf-8")
worker = Path("worker.js").read_text(encoding="utf-8")

assert "color-scheme:light" in html, "Agent Workspace must use a light color scheme"
assert 'id="taskPrompt"' in html, "Task prompt input is missing"
assert 'id="createTask"' in html, "Create-plan control is missing"
assert 'id="tasks"' in html, "Task history container is missing"
assert 'https://omnix-brain.aryaone4565.workers.dev' in html, "Agent page is not connected to the OMNIX Worker"
assert 'location.href=\'./agent.html\'' in index, "Main OMNIX navigation link is missing"
assert 'request.method === "GET" && earlyUrl.pathname === "/agent/tasks"' in worker, "Authenticated task listing route is missing"
assert 'url.pathname === "/agent/tasks"' in worker, "Task planning route is missing"
assert 'WHERE user_id = ? ORDER BY created_at DESC LIMIT 50' in worker, "Task history is not scoped to the authenticated user"
assert 'authenticatedUser.uid' in worker, "Task creation is not scoped to the authenticated user"
assert 'CREATE TABLE IF NOT EXISTS omnix_agent_tasks' in worker, "Agent task storage schema is missing"
assert 'status: "planned"' in worker, "New tasks must be recorded as planned, not falsely marked executed"
print("OMNIX Phase 1 Agent Workspace regression checks passed.")
