# Security Policy — BS Code

**BS Code** is designed with **privacy, zero telemetry, and agentic execution safety** as core principles:

- **Zero Telemetry by Default:** `telemetry.telemetryLevel` defaults to `"off"`, Microsoft online experiments are disabled, and background extension update polling is off.
- **No Plaintext API Keys in Workspaces:** Provider API keys in **BS Code Agentic Studio** (`extensions/bscode-agent`) are stored exclusively in VS Code `SecretStorage` — never written to `.bscode/` or repo files.
- **Command Security Guardrail Gate:** Both the IDE Agentic Studio and native compiled `bscode guard` CLI inspect shell commands before execution, blocking destructive patterns (`rm -rf`, `curl | sh`, `mkfs`, credential exfiltration) and logging actions locally to `.bscode/audit.log`.
- **Self-Hosted Webviews:** Webviews are served directly from BS Code's own server origin without depending on third-party CDNs.

---

## Reporting a Vulnerability

If you discover a security vulnerability in **BS Code**, **BS Code Agentic Studio**, or the **Blyx CLI tools**:

1. **Please do NOT open a public GitHub issue** for unpatched security vulnerabilities.
2. Report privately via [GitHub Private Vulnerability Reporting](https://github.com/Rahulchaube1/Bcode/security/advisories/new) or contact **Rahul Chaube** directly via [rahulchaube1.com](https://www.rahulchaube1.com/) / [LinkedIn](https://www.linkedin.com/in/rahulchaube1/).
3. Include reproduction steps, affected files, and impact. We will acknowledge reports promptly and coordinate a fix and release.
