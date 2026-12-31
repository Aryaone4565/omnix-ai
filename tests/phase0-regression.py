#!/usr/bin/env python3
"""Static regression checks for OMNIX Phase 0. No external dependencies."""
from pathlib import Path

html = Path("index.html").read_text(encoding="utf-8")
worker = Path("worker.js").read_text(encoding="utf-8")

assert 'id="omnix-phase0-theme-fix"' in html, "Final theme override stylesheet is missing"
assert 'html[data-om-theme="dark"]' in html, "Dark theme override is missing"
assert 'html[data-om-theme="system"]' in html, "System theme override is missing"
assert 'id="settingsMemoryEnabled"' in html, "Memory preference control is missing"
assert 'preferences: workspaceSettings' in html, "Chat request does not send preferences"
assert 'const memoryEnabled = preferences.memoryEnabled !== false;' in worker, "Worker memory preference gate is missing"
assert 'const recallEnabled = preferences.recallEnabled !== false;' in worker, "Worker recall preference gate is missing"
assert 'const saved = memoryEnabled' in worker, "Saved-memory retrieval is not gated"
assert 'const summaryRows = recallEnabled' in worker, "Cross-chat summary retrieval is not gated"
assert 'if (memoryEnabled) await saveDurableMemories' in worker, "Automatic memory saving is not gated"
assert 'if (preferences.memoryEnabled === false)' in worker, "Memory context suppression is missing"
assert r"\nfunction buildContextualSearchQuery" not in worker, "Worker contains a stray literal newline escape before a function"
print("OMNIX Phase 0 static regression checks passed.")
