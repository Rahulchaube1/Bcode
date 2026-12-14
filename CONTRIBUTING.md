# Contributing to BS Code

Thank you for helping make **BS Code** the fastest, most transparent, zero-telemetry Agentic IDE!

Whether you're fixing a bug, adding a model provider adapter, improving **BS Code Agentic Studio**, optimizing web/server performance, or expanding **Blyx 0.6.0** tooling, pull requests and discussions are always welcome.

---

## Ways to Contribute

- **Star & Share:** Starring [Rahulchaube1/Bcode](https://github.com/Rahulchaube1/Bcode) and sharing your workflow helps other developers discover a telemetry-free, zero-lock-in IDE.
- **Report Issues & Request Features:** Open an issue or start a thread in [GitHub Discussions](https://github.com/Rahulchaube1/Bcode/discussions).
- **Improve BS Code Agentic Studio (`extensions/bscode-agent/`):** Zero external `node_modules` dependencies — keep additions fast, clean, and unit-tested.
- **Expand Native Blyx Tools (`blyx-tools/`):** Write and verify `.blyx` tools with `blyxc 0.6.0`.
- **Add Built-in Themes, Snippets & Language Support (`extensions/`).**

---

## Local Development Setup

### Prerequisites
- **Node.js `v24.22.3`** (see `.nvmrc`) and **`pnpm 12.26.0`**
- **[Blyx 0.6.0](https://github.com/Rahulchaube1/blyxxxx/releases/tag/v0.6.0)** (`blyxc`) for native CLI changes
- On Linux: `libx11-dev libxkbfile-dev libkrb5-dev libsecret-1-dev`

### Quick Dev Loop
```sh
# 1. Install dependencies
pnpm install

# 2. Build minified BS Code Web server & workbench
node build/next/index.ts bundle --out out --target server-web --minify --nls
pnpm run gulp copy-codicons

# 3. Run BS Code Agentic Studio unit tests
node -e '
const g = require("./extensions/bscode-agent/lib/guardrails");
const c = require("./extensions/bscode-agent/lib/checkpoints");
console.log("Guardrails OK:", g.inspectCommandSafety("rm -rf /").verdict);
'

# 4. Launch local BS Code Web server
node out/server-main.js --host 127.0.0.1 --port 8080 --without-connection-token --disable-telemetry --accept-server-license-terms
```

---

## Pull Request Guidelines

1. Keep diffs focused and scoped (follow the Spec-First principle in [BSCODE.md](BSCODE.md)).
2. Never add telemetry, tracking beacons, or vendor-locked closed APIs by default.
3. Ensure `BS Code CI` passes cleanly before requesting review.
4. Credit upstream Code - OSS where relevant and preserve MIT license headers.

---

Maintained by **[Rahul Chaube](https://www.rahulchaube1.com/)** · [GitHub](https://github.com/Rahulchaube1) · [LinkedIn](https://www.linkedin.com/in/rahulchaube1/) · [X](https://x.com/RahulChaube_)
