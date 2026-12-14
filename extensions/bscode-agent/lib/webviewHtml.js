'use strict';

function getWebviewHtml(webview, nonce, logoDataUri) {
	return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';" />
<title>BS Code Agentic Studio</title>
<style>
  :root {
    --bs-accent: #3b28f5;
    --bs-accent-soft: rgba(59, 40, 245, 0.16);
    --bs-ok: #16a34a;
    --bs-warn: #d97706;
    --bs-danger: #dc2626;
    --bs-border: var(--vscode-panel-border, rgba(128,128,128,0.25));
    --bs-card: var(--vscode-editorWidget-background, rgba(128,128,128,0.08));
    --bs-muted: var(--vscode-descriptionForeground, #8b949e);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 0;
    font-family: var(--vscode-font-family, system-ui, -apple-system, sans-serif);
    font-size: var(--vscode-font-size, 13px);
    color: var(--vscode-foreground);
    background: var(--vscode-sideBar-background);
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
  }
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px 8px;
    border-bottom: 1px solid var(--bs-border);
    gap: 8px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .brand img {
    width: 22px;
    height: 22px;
    border-radius: 5px;
    flex-shrink: 0;
  }
  .brand-title {
    font-weight: 700;
    font-size: 13px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .pill {
    font-size: 11px;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--bs-accent-soft);
    color: var(--vscode-foreground);
    border: 1px solid rgba(59, 40, 245, 0.4);
    white-space: nowrap;
  }
  .meter {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 12px;
    font-size: 11px;
    background: var(--bs-card);
    border-bottom: 1px solid var(--bs-border);
    gap: 6px;
    flex-wrap: wrap;
  }
  .meter strong { font-weight: 600; }
  .meter-bar-wrap {
    width: 100%;
    height: 3px;
    background: rgba(128,128,128,0.2);
    border-radius: 999px;
    overflow: hidden;
    margin-top: 2px;
  }
  .meter-bar {
    height: 100%;
    width: 0%;
    background: linear-gradient(90deg, #3b28f5, #22c55e);
    transition: width 0.2s ease;
  }
  .tabs {
    display: flex;
    border-bottom: 1px solid var(--bs-border);
    padding: 0 6px;
    gap: 2px;
    overflow-x: auto;
  }
  .tab {
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--bs-muted);
    padding: 7px 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .tab.active {
    color: var(--vscode-foreground);
    border-bottom-color: var(--bs-accent);
  }
  .panel {
    display: none;
    flex: 1;
    flex-direction: column;
    overflow: hidden;
  }
  .panel.active { display: flex; }
  .scroll {
    flex: 1;
    overflow-y: auto;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .quick-bar {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
    padding: 7px 12px;
    border-bottom: 1px solid var(--bs-border);
  }
  .btn {
    border: 1px solid var(--bs-border);
    background: var(--vscode-button-secondaryBackground, rgba(128,128,128,0.16));
    color: var(--vscode-button-secondaryForeground, var(--vscode-foreground));
    padding: 4px 8px;
    border-radius: 5px;
    font-size: 11.5px;
    cursor: pointer;
    font-weight: 500;
  }
  .btn:hover { opacity: 0.9; }
  .btn-primary {
    background: var(--bs-accent);
    color: #fff;
    border-color: var(--bs-accent);
  }
  .btn-ok { background: var(--bs-ok); color: #fff; border-color: var(--bs-ok); }
  .btn-danger { background: var(--bs-danger); color: #fff; border-color: var(--bs-danger); }
  .mode-row {
    display: flex;
    gap: 4px;
  }
  .mode-btn {
    flex: 1;
    padding: 5px 6px;
    border-radius: 5px;
    border: 1px solid var(--bs-border);
    background: transparent;
    color: var(--bs-muted);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
  .mode-btn.active {
    background: var(--bs-accent);
    color: #fff;
    border-color: var(--bs-accent);
  }
  .msg {
    padding: 9px 10px;
    border-radius: 8px;
    border: 1px solid var(--bs-border);
    background: var(--bs-card);
    line-height: 1.45;
    word-break: break-word;
  }
  .msg.user {
    background: var(--bs-accent-soft);
    border-color: rgba(59, 40, 245, 0.35);
  }
  .msg-meta {
    display: flex;
    justify-content: space-between;
    font-size: 10.5px;
    color: var(--bs-muted);
    margin-bottom: 5px;
  }
  .msg-body { white-space: pre-wrap; font-size: 12.5px; }
  .msg-body code {
    font-family: var(--vscode-editor-font-family, monospace);
    background: rgba(128,128,128,0.16);
    padding: 1px 4px;
    border-radius: 3px;
  }
  .edit-card {
    margin-top: 8px;
    padding: 8px;
    border-radius: 6px;
    border: 1px solid rgba(59, 40, 245, 0.45);
    background: rgba(59, 40, 245, 0.08);
  }
  .edit-card-title {
    font-weight: 600;
    font-size: 12px;
    margin-bottom: 6px;
    font-family: var(--vscode-editor-font-family, monospace);
  }
  .edit-actions { display: flex; gap: 6px; flex-wrap: wrap; }
  .composer {
    padding: 8px 12px 10px;
    border-top: 1px solid var(--bs-border);
    display: flex;
    flex-direction: column;
    gap: 6px;
    background: var(--vscode-sideBar-background);
  }
  textarea, input, select {
    width: 100%;
    border: 1px solid var(--vscode-input-border, var(--bs-border));
    background: var(--vscode-input-background);
    color: var(--vscode-input-foreground);
    border-radius: 6px;
    padding: 7px 8px;
    font-family: inherit;
    font-size: 12.5px;
  }
  textarea { resize: none; min-height: 58px; }
  .card {
    padding: 9px 10px;
    border-radius: 7px;
    border: 1px solid var(--bs-border);
    background: var(--bs-card);
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .badge {
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 4px;
  }
  .badge.SAFE { background: rgba(22,163,74,0.18); color: #22c55e; }
  .badge.WARN { background: rgba(217,119,6,0.2); color: #f59e0b; }
  .badge.BLOCKED { background: rgba(220,38,38,0.22); color: #ef4444; }
  .muted { color: var(--bs-muted); font-size: 11.5px; }
  .mono { font-family: var(--vscode-editor-font-family, monospace); font-size: 11.5px; }
  label { font-size: 11.5px; font-weight: 600; color: var(--bs-muted); }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <img src="${logoDataUri}" alt="BS Code" />
      <span class="brand-title">BS Code Agentic Studio</span>
    </div>
    <span class="pill" id="providerPill">Local Engine</span>
  </div>

  <div class="meter">
    <span>Tokens: <strong id="tokenCount">0</strong> · Ctx: <strong id="ctxTokens">0</strong></span>
    <span>Cost: <strong id="costText">$0.0000</strong> / <span id="budgetText">$1.00</span></span>
    <div class="meter-bar-wrap"><div class="meter-bar" id="budgetBar"></div></div>
  </div>

  <div class="tabs">
    <button class="tab active" data-tab="agent">Agent</button>
    <button class="tab" data-tab="context">Context</button>
    <button class="tab" data-tab="checkpoints">Checkpoints</button>
    <button class="tab" data-tab="guardrails">Guardrails</button>
    <button class="tab" data-tab="models">Models</button>
  </div>

  <!-- AGENT PANEL -->
  <div class="panel active" id="panel-agent">
    <div class="quick-bar">
      <button class="btn btn-primary" id="btnBlyxRun" title="Run active .blyx file with blyxc">▶ Run Blyx</button>
      <button class="btn" id="btnBlyxCheck" title="Syntax-check active .blyx file">✓ Check</button>
      <button class="btn" id="btnBlyxBuild" title="Build native executable with blyxc">⚙ Native Build</button>
      <button class="btn" id="btnQuickCp" title="Snapshot workspace files before editing">↺ +Checkpoint</button>
    </div>
    <div class="scroll" id="chatFeed"></div>
    <div class="composer">
      <div class="mode-row">
        <button class="mode-btn active" data-mode="spec">Spec / Plan</button>
        <button class="mode-btn" data-mode="agent">Agent (Guarded)</button>
        <button class="mode-btn" data-mode="review">Review (Read-Only)</button>
      </div>
      <textarea id="promptInput" placeholder="Describe a task, bug, or spec… (Ctrl+Enter to send)"></textarea>
      <div class="row">
        <span class="muted" id="activeFileHint">Active: none</span>
        <button class="btn btn-primary" id="btnSend">Send ↵</button>
      </div>
    </div>
  </div>

  <!-- CONTEXT PANEL -->
  <div class="panel" id="panel-context">
    <div class="scroll">
      <div class="card">
        <div class="row">
          <strong>Persistent Project Memory</strong>
          <button class="btn btn-primary" id="btnInitMemory">Open / Init BSCODE.md</button>
        </div>
        <div class="muted">Zero context rot: architecture rules in <code>BSCODE.md</code> are pinned across sessions and counted transparently.</div>
      </div>
      <div class="row">
        <strong>Pinned Context Files</strong>
        <div style="display:flex;gap:5px;">
          <button class="btn" id="btnPinActive">+ Pin Active</button>
          <button class="btn" id="btnPruneCtx">Clear</button>
        </div>
      </div>
      <div id="contextList" style="display:flex;flex-direction:column;gap:6px;"></div>
    </div>
  </div>

  <!-- CHECKPOINTS PANEL -->
  <div class="panel" id="panel-checkpoints">
    <div class="scroll">
      <div class="card">
        <div class="row">
          <strong>Time-Travel Checkpoints</strong>
          <button class="btn btn-primary" id="btnCreateCp">+ New Snapshot</button>
        </div>
        <div class="muted">Every agent edit automatically saves a snapshot to <code>.bscode/checkpoints/</code> for instant 1-click rollback.</div>
      </div>
      <div id="checkpointList" style="display:flex;flex-direction:column;gap:8px;"></div>
    </div>
  </div>

  <!-- GUARDRAILS PANEL -->
  <div class="panel" id="panel-guardrails">
    <div class="scroll">
      <div class="card">
        <strong>Command Security Guardrail Gate</strong>
        <div class="muted">Scans shell commands for destructive ops, remote pipe execution, and secret exfiltration before running.</div>
        <input id="guardCmdInput" placeholder="Test or run a command (e.g. rm -rf / or ./blyx-tools/bin/bscode bench)" />
        <div class="row">
          <button class="btn" id="btnCheckGuard">Inspect Safety</button>
          <button class="btn btn-primary" id="btnRunGuard">Guarded Run</button>
        </div>
        <div id="guardResult"></div>
      </div>
      <strong>Local Security Audit Log</strong>
      <div id="auditList" style="display:flex;flex-direction:column;gap:6px;"></div>
    </div>
  </div>

  <!-- MODELS PANEL -->
  <div class="panel" id="panel-models">
    <div class="scroll">
      <div class="card">
        <div class="row">
          <strong>Free AI Models Hub (Zero Copilot)</strong>
          <span class="badge SAFE">$0.00 FREE</span>
        </div>
        <div class="muted">1-click switch across free zero-key cloud models, local Ollama/LM Studio, and free cloud tiers (OpenRouter :free, Groq, Gemini, Hugging Face).</div>
        <div id="freePresetsList" style="display:flex;flex-direction:column;gap:6px;margin-top:4px;"></div>
      </div>
      <div class="card">
        <strong>Provider & BYOK Settings</strong>
        <label for="selProvider">Provider</label>
        <select id="selProvider">
          <option value="offline">BS Code Local Engine (Free · Offline · No Key)</option>
          <option value="pollinations">Pollinations AI (Free · Cloud · No API Key)</option>
          <option value="ollama">Ollama (Free · Local — localhost:11434)</option>
          <option value="lmstudio">LM Studio (Free · Local — localhost:1234)</option>
          <option value="openrouter-free">OpenRouter Free Tier (:free models · $0.00)</option>
          <option value="groq">Groq Free Tier (Llama 3.3 / Qwen3 · $0.00)</option>
          <option value="gemini">Google Gemini Free Tier (2.5 Flash · $0.00)</option>
          <option value="huggingface">Hugging Face Free Inference (Qwen2.5-Coder · $0.00)</option>
          <option value="openrouter">OpenRouter (BYOK Frontier)</option>
          <option value="openai">OpenAI (BYOK)</option>
          <option value="anthropic">Anthropic (BYOK)</option>
          <option value="custom">Custom OpenAI-Compatible</option>
        </select>
        <label for="inpModel">Model ID</label>
        <input id="inpModel" placeholder="e.g. qwen-coder, qwen/qwen3-coder:free, gemini-2.5-flash" />
        <label for="inpBaseUrl">Base URL (Local / Custom)</label>
        <input id="inpBaseUrl" placeholder="https://text.pollinations.ai/openai" />
        <label for="inpBudget">Hard Session Budget Cap (USD)</label>
        <input id="inpBudget" type="number" step="0.10" min="0.05" value="1.00" />
        <label for="inpApiKey">API Key (Optional for Free/Local — stored in SecretStorage)</label>
        <input id="inpApiKey" type="password" placeholder="Leave blank for Offline / Pollinations / Ollama" />
        <div class="row">
          <button class="btn btn-primary" id="btnSaveModel">Save Model Config</button>
          <button class="btn" id="btnResetMeter">Reset Meter</button>
        </div>
        <div class="muted" id="saveStatus"></div>
      </div>
    </div>
  </div>

<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  let state = {
    mode: 'spec',
    provider: 'offline',
    model: 'bscode-local-engine',
    baseUrl: '',
    sessionBudgetUsd: 1.0,
    totalTokens: 0,
    totalCostUsd: 0,
    contextTokens: 0,
    activeFile: null,
    pinnedFiles: [],
    checkpoints: [],
    auditLog: [],
    messages: []
  };

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('panel-' + btn.dataset.tab).classList.add('active');
    });
  });

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.mode;
      document.querySelectorAll('.mode-btn').forEach(m => m.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  function render() {
    document.getElementById('providerPill').textContent = state.provider === 'offline' ? 'Local Engine' : state.provider + ' · ' + state.model;
    document.getElementById('tokenCount').textContent = state.totalTokens.toLocaleString();
    document.getElementById('ctxTokens').textContent = state.contextTokens.toLocaleString();
    document.getElementById('costText').textContent = '$' + state.totalCostUsd.toFixed(4);
    document.getElementById('budgetText').textContent = '$' + Number(state.sessionBudgetUsd || 1).toFixed(2);
    const pct = Math.min(100, (state.totalCostUsd / Math.max(0.01, state.sessionBudgetUsd || 1)) * 100);
    document.getElementById('budgetBar').style.width = pct + '%';
    document.getElementById('activeFileHint').textContent = state.activeFile ? 'Active: ' + state.activeFile : 'Active: none';

    // Messages
    const feed = document.getElementById('chatFeed');
    feed.innerHTML = '';
    for (const m of state.messages) {
      const div = document.createElement('div');
      div.className = 'msg ' + (m.role === 'user' ? 'user' : 'assistant');
      let editsHtml = '';
      if (m.edits && m.edits.length) {
        editsHtml = m.edits.map((ed, idx) =>
          '<div class="edit-card">' +
            '<div class="edit-card-title">Proposed File: ' + esc(ed.path) + '</div>' +
            '<div class="edit-actions">' +
              '<button class="btn" data-action="diff" data-msgid="' + esc(m.id) + '" data-idx="' + idx + '">Preview Diff</button>' +
              '<button class="btn btn-ok" data-action="apply" data-msgid="' + esc(m.id) + '" data-idx="' + idx + '">Apply (Auto-Checkpoint)</button>' +
            '</div>' +
          '</div>'
        ).join('');
      }
      div.innerHTML =
        '<div class="msg-meta"><span>' + esc(m.label || m.role) + '</span><span>' + esc(m.meta || '') + '</span></div>' +
        '<div class="msg-body">' + esc(m.text) + '</div>' +
        editsHtml;
      feed.appendChild(div);
    }
    feed.querySelectorAll('button[data-action]').forEach(b => {
      b.addEventListener('click', () => {
        vscode.postMessage({
          type: b.dataset.action === 'diff' ? 'previewEdit' : 'applyEdit',
          msgId: b.dataset.msgid,
          editIndex: Number(b.dataset.idx)
        });
      });
    });
    feed.scrollTop = feed.scrollHeight;

    // Context list
    const ctxEl = document.getElementById('contextList');
    if (!state.pinnedFiles.length) {
      ctxEl.innerHTML = '<div class="muted">No files pinned. Click "+ Pin Active" or "Open / Init BSCODE.md".</div>';
    } else {
      ctxEl.innerHTML = state.pinnedFiles.map(f =>
        '<div class="card"><div class="row"><span class="mono">' + esc(f.relPath) + '</span>' +
        '<button class="btn" data-unpin="' + esc(f.relPath) + '">Unpin</button></div>' +
        '<div class="muted">' + f.lines + ' lines · ~' + f.tokens + ' tokens</div></div>'
      ).join('');
      ctxEl.querySelectorAll('button[data-unpin]').forEach(b => {
        b.addEventListener('click', () => vscode.postMessage({ type: 'unpinFile', relPath: b.dataset.unpin }));
      });
    }

    // Checkpoints
    const cpEl = document.getElementById('checkpointList');
    if (!state.checkpoints.length) {
      cpEl.innerHTML = '<div class="muted">No checkpoints yet. Click "+ New Snapshot" or apply any agent edit.</div>';
    } else {
      cpEl.innerHTML = state.checkpoints.map(cp =>
        '<div class="card">' +
          '<div class="row"><strong>' + esc(cp.label) + '</strong><span class="muted">' + esc((cp.createdAt || '').slice(11, 19)) + '</span></div>' +
          '<div class="muted mono">' + esc(cp.id) + ' · ' + (cp.files ? cp.files.length : 0) + ' file(s)</div>' +
          '<div class="edit-actions">' +
            '<button class="btn btn-primary" data-restore="' + esc(cp.id) + '">↺ Restore Checkpoint</button>' +
          '</div>' +
        '</div>'
      ).join('');
      cpEl.querySelectorAll('button[data-restore]').forEach(b => {
        b.addEventListener('click', () => vscode.postMessage({ type: 'restoreCheckpoint', checkpointId: b.dataset.restore }));
      });
    }

    // Free model presets
    const presetsEl = document.getElementById('freePresetsList');
    if (presetsEl && state.freePresets && state.freePresets.length) {
      presetsEl.innerHTML = state.freePresets.map((p, idx) => {
        const isCurrent = state.provider === p.provider && state.model === p.model;
        return '<div class="row" style="padding:5px 7px;border:1px solid ' + (isCurrent ? 'var(--bs-accent)' : 'var(--bs-border)') + ';border-radius:6px;background:' + (isCurrent ? 'var(--bs-accent-soft)' : 'transparent') + ';">' +
          '<div style="min-width:0;"><div style="font-size:11.5px;font-weight:600;">' + esc(p.name) + '</div>' +
          '<div class="muted mono" style="font-size:10.5px;">' + esc(p.model) + '</div></div>' +
          '<button class="btn ' + (isCurrent ? 'btn-ok' : 'btn-primary') + '" data-preset="' + idx + '">' + (isCurrent ? 'Active' : 'Use Free') + '</button>' +
        '</div>';
      }).join('');
      presetsEl.querySelectorAll('button[data-preset]').forEach(b => {
        b.addEventListener('click', () => {
          const p = state.freePresets[Number(b.dataset.preset)];
          if (!p) return;
          vscode.postMessage({
            type: 'saveModelConfig',
            provider: p.provider,
            model: p.model,
            baseUrl: p.baseUrl || '',
            sessionBudgetUsd: parseFloat(document.getElementById('inpBudget').value) || 1.0,
            apiKey: ''
          });
        });
      });
    }

    // Audit log
    const auditEl = document.getElementById('auditList');
    if (!state.auditLog.length) {
      auditEl.innerHTML = '<div class="muted">No security or checkpoint events recorded yet.</div>';
    } else {
      auditEl.innerHTML = state.auditLog.map(a =>
        '<div class="card"><div class="row"><span class="badge ' + esc(a.verdict || 'SAFE') + '">' + esc(a.verdict || a.action || 'LOG') + '</span>' +
        '<span class="muted">' + esc((a.ts || '').slice(11, 19)) + '</span></div>' +
        '<div class="mono">' + esc(a.detail || '') + '</div></div>'
      ).join('');
    }
  }

  function sendPrompt() {
    const input = document.getElementById('promptInput');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    vscode.postMessage({ type: 'sendPrompt', mode: state.mode, prompt: text });
  }

  document.getElementById('btnSend').addEventListener('click', sendPrompt);
  document.getElementById('promptInput').addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') sendPrompt();
  });
  document.getElementById('btnBlyxRun').addEventListener('click', () => vscode.postMessage({ type: 'blyxAction', action: 'run' }));
  document.getElementById('btnBlyxCheck').addEventListener('click', () => vscode.postMessage({ type: 'blyxAction', action: 'check' }));
  document.getElementById('btnBlyxBuild').addEventListener('click', () => vscode.postMessage({ type: 'blyxAction', action: 'build' }));
  document.getElementById('btnQuickCp').addEventListener('click', () => vscode.postMessage({ type: 'createCheckpoint' }));
  document.getElementById('btnCreateCp').addEventListener('click', () => vscode.postMessage({ type: 'createCheckpoint' }));
  document.getElementById('btnInitMemory').addEventListener('click', () => vscode.postMessage({ type: 'initMemory' }));
  document.getElementById('btnPinActive').addEventListener('click', () => vscode.postMessage({ type: 'pinActiveFile' }));
  document.getElementById('btnPruneCtx').addEventListener('click', () => vscode.postMessage({ type: 'clearPinned' }));

  document.getElementById('btnCheckGuard').addEventListener('click', () => {
    const cmd = document.getElementById('guardCmdInput').value.trim();
    if (cmd) vscode.postMessage({ type: 'inspectCommand', command: cmd });
  });
  document.getElementById('btnRunGuard').addEventListener('click', () => {
    const cmd = document.getElementById('guardCmdInput').value.trim();
    if (cmd) vscode.postMessage({ type: 'runGuardedCommand', command: cmd });
  });

  document.getElementById('btnSaveModel').addEventListener('click', () => {
    vscode.postMessage({
      type: 'saveModelConfig',
      provider: document.getElementById('selProvider').value,
      model: document.getElementById('inpModel').value.trim(),
      baseUrl: document.getElementById('inpBaseUrl').value.trim(),
      sessionBudgetUsd: parseFloat(document.getElementById('inpBudget').value) || 1.0,
      apiKey: document.getElementById('inpApiKey').value.trim()
    });
    document.getElementById('inpApiKey').value = '';
  });
  document.getElementById('btnResetMeter').addEventListener('click', () => vscode.postMessage({ type: 'resetMeter' }));

  window.addEventListener('message', event => {
    const msg = event.data;
    if (msg.type === 'state') {
      state = { ...state, ...msg.payload };
      document.getElementById('selProvider').value = state.provider;
      document.getElementById('inpModel').value = state.model;
      document.getElementById('inpBaseUrl').value = state.baseUrl || '';
      document.getElementById('inpBudget').value = state.sessionBudgetUsd;
      render();
    } else if (msg.type === 'guardResult') {
      const r = msg.payload;
      const rules = (r.rules || []).map(x => '<div>• <strong>' + esc(x.id) + '</strong>: ' + esc(x.reason) + '</div>').join('');
      document.getElementById('guardResult').innerHTML =
        '<div style="margin-top:6px;"><span class="badge ' + esc(r.verdict) + '">' + esc(r.verdict) + '</span> ' +
        (rules || '<span class="muted">No destructive or exfiltration patterns detected.</span>') +
        (r.output ? '<pre class="mono" style="margin-top:6px;white-space:pre-wrap;max-height:140px;overflow:auto;">' + esc(r.output) + '</pre>' : '') +
        '</div>';
    } else if (msg.type === 'saveStatus') {
      document.getElementById('saveStatus').textContent = msg.text;
    }
  });

  vscode.postMessage({ type: 'ready' });
</script>
</body>
</html>`;
}

module.exports = { getWebviewHtml };
