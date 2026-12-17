# NebulaForge — AURA Approved Workspace

This folder (aura-workspace/) is the ONLY place AURA may read/write/create/delete/build/test autonomously. Anything outside requires your permission (Execution Lab -> Security Check -> /etc/passwd -> BLOCKED).

## Layout
- Assets/Scripts/ — C# scripts: generate real ones via Execution Lab "Unity: Generate C# Script", edit in the Workspace Explorer, then copy into your Unity project.
- notes/ — human/AURA notes and learned preferences.
- artifacts/ — output of every execution (sandbox code, test reports, task notes, snapshots, build-log.txt), clickable from the Execution Lab RESULT panel.

## Rules
- No secrets or API keys in this folder — execution outputs are saved here and to Postgres by design.
- Full documentation: project root README.md, in-app "ReadMe & Usage Guide", and GET /api/aura/readme.
