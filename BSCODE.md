# BSCODE.md — Persistent Project Memory

## Architecture & Standards
- Editor: BS Code (telemetry-free, zero-lock-in Agentic IDE)
- Native CLI & Language: Blyx 0.6.0 (blyx-tools/*.blyx)

## Agentic Engineering Guardrails
1. Draft a Spec (.bscode/specs/) before multi-file edits.
2. Keep diffs minimal and verify with blyxc check / blyxc run.
3. Rely on automatic checkpoints (.bscode/checkpoints/) for instant rollback.
4. Never execute destructive or credential-exfiltrating shell commands.
