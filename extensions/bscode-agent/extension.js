'use strict';

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const {
	PROVIDER_DEFAULTS,
	FREE_MODEL_PRESETS,
	estimateTokens,
	estimateCostUsd,
	inspectCommandSafety,
	parseProposedEdits,
	callModelProvider,
	runOfflineAssistant
} = require('./lib/guardrails');

const {
	createCheckpoint,
	listCheckpoints,
	restoreCheckpoint,
	appendAuditLog,
	readAuditLog,
	safeRelPath
} = require('./lib/checkpoints');

const { getWebviewHtml } = require('./lib/webviewHtml');

function getWorkspaceRoot() {
	const folder = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
	return folder ? folder.uri.fsPath : process.cwd();
}

function resolveBlyxcBinary() {
	const candidates = [
		process.env.BLYXC_BIN,
		'/home/antigravity/.local/bin/blyxc',
		path.join(process.env.HOME || '', '.local', 'bin', 'blyxc'),
		'blyxc'
	].filter(Boolean);
	for (const candidate of candidates) {
		if (candidate === 'blyxc' || fs.existsSync(candidate)) {
			return candidate;
		}
	}
	return 'blyxc';
}

function runProcess(cmd, args, cwd, timeoutMs = 20000) {
	return new Promise(resolve => {
		const started = Date.now();
		const child = cp.spawn(cmd, args, { cwd, shell: false });
		let stdout = '';
		let stderr = '';
		let killed = false;
		const timer = setTimeout(() => {
			killed = true;
			child.kill('SIGKILL');
		}, timeoutMs);
		child.stdout.on('data', d => { stdout += d.toString('utf8'); });
		child.stderr.on('data', d => { stderr += d.toString('utf8'); });
		child.on('error', err => {
			clearTimeout(timer);
			resolve({ code: -1, stdout, stderr: err.message, ms: Date.now() - started });
		});
		child.on('close', code => {
			clearTimeout(timer);
			resolve({
				code: killed ? 124 : (code ?? 0),
				stdout,
				stderr: killed ? `${stderr}\n[Timed out after ${timeoutMs}ms]` : stderr,
				ms: Date.now() - started
			});
		});
	});
}

function runShellCommand(command, cwd, timeoutMs = 20000) {
	return runProcess('/bin/bash', ['-lc', command], cwd, timeoutMs);
}

class BSCodeAgentProvider {
	constructor(context, outputChannel, statusBarItem) {
		this._context = context;
		this._output = outputChannel;
		this._statusBar = statusBarItem;
		this._view = undefined;
		this._pinnedRelPaths = new Set();
		this._totalTokens = 0;
		this._totalCostUsd = 0;
		this._messages = [
			{
				id: 'welcome-1',
				role: 'assistant',
				label: 'BS Code Agentic Studio',
				meta: 'Zero Telemetry · Zero Lock-In',
				text: [
					'Welcome to BS Code Agentic Studio — engineered to solve the top 2026 agentic IDE pain points:',
					'• Spec-First / Guarded Agent / Read-Only Review modes (prevents "almost-right" scope creep)',
					'• Zero-lock-in BYOK + Local Ollama / LM Studio + Offline Local Engine',
					'• Live token & USD cost meter with an enforceable hard session budget cap',
					'• Automatic pre-edit checkpoints (.bscode/checkpoints/) + side-by-side Diff + 1-click Rollback',
					'• Command Security Guardrail scanner + local Audit Log',
					'• 1-click Blyx 0.6.0 Run / Check / Native Build verification loop'
				].join('\n')
			}
		];

		// Auto-pin BSCODE.md if present in workspace
		const root = getWorkspaceRoot();
		if (fs.existsSync(path.join(root, 'BSCODE.md'))) {
			this._pinnedRelPaths.add('BSCODE.md');
		}
	}

	resolveWebviewView(webviewView) {
		this._view = webviewView;
		webviewView.webview.options = { enableScripts: true };
		const nonce = crypto.randomBytes(16).toString('hex');
		const logoPath = path.join(this._context.extensionPath, '..', '..', 'resources', 'server', 'code-192.png');
		let logoDataUri = '';
		try {
			if (fs.existsSync(logoPath)) {
				logoDataUri = 'data:image/png;base64,' + fs.readFileSync(logoPath).toString('base64');
			}
		} catch { /* ignore */ }

		webviewView.webview.html = getWebviewHtml(webviewView.webview, nonce, logoDataUri);
		webviewView.webview.onDidReceiveMessage(msg => this._handleMessage(msg));
		this.postState();
	}

	_getConfig() {
		const cfg = vscode.workspace.getConfiguration('bscode.agent');
		const provider = cfg.get('provider', 'offline');
		const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.offline;
		return {
			provider,
			model: cfg.get('model', defaults.defaultModel) || defaults.defaultModel,
			baseUrl: cfg.get('baseUrl', defaults.baseUrl),
			sessionBudgetUsd: cfg.get('sessionBudgetUsd', 1.0),
			autoCheckpoint: cfg.get('autoCheckpoint', true),
			strictGuardrails: cfg.get('strictGuardrails', true)
		};
	}

	_getActiveRelPath() {
		const editor = vscode.window.activeTextEditor;
		if (!editor || editor.document.uri.scheme !== 'file') {
			return null;
		}
		const root = getWorkspaceRoot();
		const rel = path.relative(root, editor.document.uri.fsPath);
		return rel.startsWith('..') ? null : rel;
	}

	_collectPinnedContexts() {
		const root = getWorkspaceRoot();
		const paths = new Set(this._pinnedRelPaths);
		const active = this._getActiveRelPath();
		if (active) {
			paths.add(active);
		}
		const contexts = [];
		for (const relPath of paths) {
			try {
				const { abs } = safeRelPath(root, relPath);
				if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
					continue;
				}
				const content = fs.readFileSync(abs, 'utf8').slice(0, 60000);
				contexts.push({
					relPath,
					lines: content.split('\n').length,
					tokens: estimateTokens(content),
					content
				});
			} catch { /* ignore */ }
		}
		return contexts;
	}

	_updateStatusBar() {
		const cfg = this._getConfig();
		this._statusBar.text = `$(sparkle) BS Agent · ${cfg.provider === 'offline' ? 'Local' : cfg.provider} · $${this._totalCostUsd.toFixed(3)}`;
		this._statusBar.tooltip = `BS Code Agentic Studio | Tokens: ${this._totalTokens.toLocaleString()} | Cap: $${cfg.sessionBudgetUsd.toFixed(2)}`;
	}

	postState() {
		this._updateStatusBar();
		if (!this._view) {
			return;
		}
		const root = getWorkspaceRoot();
		const cfg = this._getConfig();
		const pinned = this._collectPinnedContexts();
		const contextTokens = pinned.reduce((s, f) => s + f.tokens, 0);
		this._view.webview.postMessage({
			type: 'state',
			payload: {
				provider: cfg.provider,
				model: cfg.model,
				baseUrl: cfg.baseUrl,
				sessionBudgetUsd: cfg.sessionBudgetUsd,
				totalTokens: this._totalTokens,
				totalCostUsd: this._totalCostUsd,
				contextTokens,
				activeFile: this._getActiveRelPath(),
				pinnedFiles: pinned.map(({ relPath, lines, tokens }) => ({ relPath, lines, tokens })),
				checkpoints: listCheckpoints(root),
				auditLog: readAuditLog(root),
				freePresets: FREE_MODEL_PRESETS,
				messages: this._messages.slice(-30)
			}
		});
	}

	async _handleMessage(msg) {
		const root = getWorkspaceRoot();
		try {
			switch (msg.type) {
				case 'ready':
					this.postState();
					break;
				case 'sendPrompt':
					await this._handlePrompt(msg.mode || 'spec', msg.prompt || '');
					break;
				case 'blyxAction':
					await this.runBlyxAction(msg.action);
					break;
				case 'pinActiveFile': {
					const active = this._getActiveRelPath();
					if (active) {
						this._pinnedRelPaths.add(active);
						this.postState();
					} else {
						vscode.window.showInformationMessage('Open a workspace file first to pin it to BS Code Agent context.');
					}
					break;
				}
				case 'unpinFile':
					this._pinnedRelPaths.delete(msg.relPath);
					this.postState();
					break;
				case 'clearPinned':
					this._pinnedRelPaths.clear();
					this.postState();
					break;
				case 'initMemory':
					await this.initProjectMemory();
					break;
				case 'createCheckpoint':
					await this.createManualCheckpoint();
					break;
				case 'restoreCheckpoint':
					await this._restoreCheckpoint(msg.checkpointId);
					break;
				case 'previewEdit':
					await this._previewProposedEdit(msg.msgId, msg.editIndex);
					break;
				case 'applyEdit':
					await this._applyProposedEdit(msg.msgId, msg.editIndex);
					break;
				case 'inspectCommand': {
					const verdict = inspectCommandSafety(msg.command);
					appendAuditLog(root, { action: 'guardrail-check', verdict: verdict.verdict, detail: msg.command });
					this._view?.webview.postMessage({ type: 'guardResult', payload: verdict });
					this.postState();
					break;
				}
				case 'runGuardedCommand':
					await this._runGuardedCommand(msg.command);
					break;
				case 'saveModelConfig':
					await this._saveModelConfig(msg);
					break;
				case 'resetMeter':
					this._totalTokens = 0;
					this._totalCostUsd = 0;
					this.postState();
					break;
			}
		} catch (err) {
			this._messages.push({
				id: `err-${Date.now()}`,
				role: 'assistant',
				label: 'BS Code Agent Error',
				meta: 'Error',
				text: String(err && err.message ? err.message : err)
			});
			this.postState();
		}
	}

	async _handlePrompt(mode, prompt) {
		const root = getWorkspaceRoot();
		const cfg = this._getConfig();
		const pinnedContexts = this._collectPinnedContexts();
		const activeFile = this._getActiveRelPath();

		this._messages.push({
			id: `u-${Date.now()}`,
			role: 'user',
			label: `You (${mode.toUpperCase()})`,
			meta: `${estimateTokens(prompt)} tok`,
			text: prompt
		});
		this.postState();

		// Enforce hard session USD cap before calling paid providers
		const providerMeta = PROVIDER_DEFAULTS[cfg.provider] || PROVIDER_DEFAULTS.offline;
		if (!providerMeta.free) {
			if (this._totalCostUsd >= cfg.sessionBudgetUsd) {
				this._messages.push({
					id: `cap-${Date.now()}`,
					role: 'assistant',
					label: 'Budget Guardrail',
					meta: 'BLOCKED',
					text: `Hard session budget cap ($${cfg.sessionBudgetUsd.toFixed(2)}) reached ($${this._totalCostUsd.toFixed(4)} spent). Increase your cap in Models or switch to Ollama / Offline Local Engine.`
				});
				appendAuditLog(root, { action: 'budget-cap', verdict: 'BLOCKED', detail: `Cap $${cfg.sessionBudgetUsd} reached` });
				this.postState();
				return;
			}
		}

		let result;
		if (cfg.provider === 'offline') {
			result = runOfflineAssistant({ mode, prompt, pinnedContexts, activeFile, workspaceRoot: root });
		} else {
			const apiKey = await this._context.secrets.get(`bscode.agent.apiKey.${cfg.provider}`);
			const modeInstructions = mode === 'spec'
				? 'MODE: SPEC-FIRST. Do NOT rewrite existing source files. Produce a concise implementation spec inside a ```file:.bscode/specs/plan.md``` block with clear scope, file list, and verification commands.'
				: mode === 'review'
					? 'MODE: READ-ONLY REVIEW. Audit for bugs, edge cases, and security issues. Do NOT output file edit blocks.'
					: 'MODE: GUARDED AGENT. Keep edits minimal and scoped. For any file change, wrap full updated content inside ```file:relative/path``` fenced blocks so BS Code can checkpoint and show side-by-side diffs before applying.';

			const contextBlock = pinnedContexts.map(f => `--- FILE: ${f.relPath} ---\n${f.content}`).join('\n\n');
			const systemPrompt = `You are BS Code Agentic Studio, a precise, minimal-diff coding engineer.\n${modeInstructions}`;
			const userPrompt = contextBlock ? `${prompt}\n\nPinned Workspace Context:\n${contextBlock}` : prompt;

			result = await callModelProvider({
				provider: cfg.provider,
				model: cfg.model,
				baseUrl: cfg.baseUrl,
				apiKey,
				systemPrompt,
				userPrompt
			});
		}

		const cost = estimateCostUsd(cfg.provider, result.inputTokens, result.outputTokens);
		this._totalTokens += (result.inputTokens + result.outputTokens);
		this._totalCostUsd += cost;

		const edits = mode === 'review' ? [] : parseProposedEdits(result.text);
		this._messages.push({
			id: `a-${Date.now()}`,
			role: 'assistant',
			label: `${cfg.provider === 'offline' ? 'BS Code Local Engine' : cfg.model}`,
			meta: `${result.inputTokens + result.outputTokens} tok · $${cost.toFixed(4)}`,
			text: result.text,
			edits
		});
		this.postState();
	}

	_findEdit(msgId, editIndex) {
		const msg = this._messages.find(m => m.id === msgId);
		return msg && msg.edits ? msg.edits[editIndex] : null;
	}

	async _previewProposedEdit(msgId, editIndex) {
		const edit = this._findEdit(msgId, editIndex);
		if (!edit) {
			return;
		}
		const root = getWorkspaceRoot();
		const { abs, rel } = safeRelPath(root, edit.path);
		const tmpDir = path.join(root, '.bscode', 'tmp-diff');
		fs.mkdirSync(tmpDir, { recursive: true });
		const proposedPath = path.join(tmpDir, path.basename(rel) + '.proposed');
		fs.writeFileSync(proposedPath, edit.content, 'utf8');

		const leftUri = fs.existsSync(abs)
			? vscode.Uri.file(abs)
			: vscode.Uri.file(path.join(tmpDir, 'empty.txt'));
		if (!fs.existsSync(abs)) {
			fs.writeFileSync(leftUri.fsPath, '', 'utf8');
		}
		await vscode.commands.executeCommand('vscode.diff', leftUri, vscode.Uri.file(proposedPath), `BS Code Diff: ${rel}`);
	}

	async _applyProposedEdit(msgId, editIndex) {
		const edit = this._findEdit(msgId, editIndex);
		if (!edit) {
			return;
		}
		const root = getWorkspaceRoot();
		const cfg = this._getConfig();
		const { abs, rel } = safeRelPath(root, edit.path);

		let cpManifest = null;
		if (cfg.autoCheckpoint) {
			cpManifest = createCheckpoint(root, `Before edit: ${rel}`, [rel]);
		}
		fs.mkdirSync(path.dirname(abs), { recursive: true });
		fs.writeFileSync(abs, edit.content, 'utf8');
		appendAuditLog(root, { action: 'apply-edit', verdict: 'SAFE', detail: `${rel}${cpManifest ? ` (checkpoint ${cpManifest.id})` : ''}` });

		const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(abs));
		await vscode.window.showTextDocument(doc, { preview: false });
		this._messages.push({
			id: `applied-${Date.now()}`,
			role: 'assistant',
			label: 'BS Code Checkpoint Engine',
			meta: cpManifest ? cpManifest.id : 'Applied',
			text: `Applied edit to ${rel}.${cpManifest ? ` Automatic rollback checkpoint saved as ${cpManifest.id}.` : ''}`
		});
		this.postState();
	}

	async createManualCheckpoint() {
		const root = getWorkspaceRoot();
		const targets = [...this._pinnedRelPaths];
		const active = this._getActiveRelPath();
		if (active) {
			targets.push(active);
		}
		if (targets.length === 0 && fs.existsSync(path.join(root, 'blyx-tools', 'hello.blyx'))) {
			targets.push('blyx-tools/hello.blyx');
		}
		const cpManifest = createCheckpoint(root, `Snapshot (${targets.length} file${targets.length === 1 ? '' : 's'})`, targets);
		appendAuditLog(root, { action: 'checkpoint-create', verdict: 'SAFE', detail: `${cpManifest.id}: ${targets.join(', ')}` });
		vscode.window.showInformationMessage(`BS Code checkpoint saved: ${cpManifest.id}`);
		this.postState();
	}

	async _restoreCheckpoint(checkpointId) {
		const root = getWorkspaceRoot();
		const res = restoreCheckpoint(root, checkpointId);
		appendAuditLog(root, { action: 'checkpoint-restore', verdict: 'SAFE', detail: `Restored ${res.id} (${res.restoredCount} file(s))` });
		vscode.window.showInformationMessage(`BS Code restored checkpoint ${res.id} (${res.restoredCount} file(s)).`);
		this.postState();
	}

	async initProjectMemory() {
		const root = getWorkspaceRoot();
		const memPath = path.join(root, 'BSCODE.md');
		if (!fs.existsSync(memPath)) {
			const template = [
				'# BSCODE.md — Persistent Project Memory',
				'',
				'## Project Overview',
				'- Repository: BS Code (telemetry-free, Blyx-powered Agentic IDE)',
				'- Primary Native Language: Blyx 0.6.0 (`blyx-tools/*.blyx`)',
				'',
				'## Engineering Rules for BS Code Agents',
				'1. Always draft a short Spec before modifying multiple files.',
				'2. Keep diffs minimal and scoped — avoid rewriting untouched code.',
				'3. Never run destructive shell commands without explicit user approval.',
				'4. Verify every `.blyx` change with `blyxc check` and `blyxc run`.',
				''
			].join('\n');
			fs.writeFileSync(memPath, template, 'utf8');
		}
		this._pinnedRelPaths.add('BSCODE.md');
		const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(memPath));
		await vscode.window.showTextDocument(doc, { preview: false });
		this.postState();
	}

	async _runGuardedCommand(command) {
		const root = getWorkspaceRoot();
		const cfg = this._getConfig();
		const check = inspectCommandSafety(command);

		if (check.verdict === 'BLOCKED' && cfg.strictGuardrails) {
			appendAuditLog(root, { action: 'command-blocked', verdict: 'BLOCKED', detail: command });
			this._view?.webview.postMessage({ type: 'guardResult', payload: check });
			this.postState();
			vscode.window.showWarningMessage(`BS Code Security Guardrail BLOCKED command: ${command}`);
			return;
		}

		if (check.verdict === 'WARN') {
			const choice = await vscode.window.showWarningMessage(
				`BS Code Guardrail Warning (${check.rules.map(r => r.id).join(', ')}): Run "${command}"?`,
				{ modal: true },
				'Approve & Run'
			);
			if (choice !== 'Approve & Run') {
				appendAuditLog(root, { action: 'command-denied', verdict: 'WARN', detail: command });
				this.postState();
				return;
			}
		}

		const res = await runShellCommand(command, root);
		const output = [res.stdout, res.stderr].filter(Boolean).join('\n').trim() || `(exit code ${res.code} in ${res.ms}ms)`;
		appendAuditLog(root, { action: 'command-run', verdict: check.verdict, detail: `${command} -> exit ${res.code} (${res.ms}ms)` });
		this._output.appendLine(`[BS Code Guarded Run] $ ${command}\n${output}\n`);
		this._view?.webview.postMessage({ type: 'guardResult', payload: { ...check, output: `[exit ${res.code} · ${res.ms}ms]\n${output}` } });
		this.postState();
	}

	async runBlyxAction(action) {
		const root = getWorkspaceRoot();
		const editor = vscode.window.activeTextEditor;
		let targetFile = editor && editor.document.uri.scheme === 'file' && editor.document.uri.fsPath.endsWith('.blyx')
			? editor.document.uri.fsPath
			: path.join(root, 'blyx-tools', 'hello.blyx');

		if (!fs.existsSync(targetFile)) {
			vscode.window.showErrorMessage(`Blyx file not found: ${targetFile}`);
			return;
		}
		if (editor && editor.document.isDirty && editor.document.uri.fsPath === targetFile) {
			await editor.document.save();
		}

		const blyxc = resolveBlyxcBinary();
		const rel = path.relative(root, targetFile);
		let args;
		if (action === 'check') {
			args = ['check', targetFile];
		} else if (action === 'build') {
			const outBin = path.join(root, 'blyx-tools', 'bin', path.basename(targetFile, '.blyx') + '-native');
			fs.mkdirSync(path.dirname(outBin), { recursive: true });
			args = ['build', targetFile, '-o', outBin, '--backend', 'selfhost'];
		} else {
			args = ['run', targetFile];
		}

		const res = await runProcess(blyxc, args, root);
		const combined = [res.stdout, res.stderr].filter(Boolean).join('\n').trim() || `(exit code ${res.code})`;
		this._output.appendLine(`[Blyx ${action.toUpperCase()}] ${rel} (${res.ms}ms, exit ${res.code})\n${combined}\n`);
		this._output.show(true);

		appendAuditLog(root, { action: `blyx-${action}`, verdict: res.code === 0 ? 'SAFE' : 'WARN', detail: `${rel} -> exit ${res.code} (${res.ms}ms)` });
		this._messages.push({
			id: `blyx-${Date.now()}`,
			role: 'assistant',
			label: `Blyx 0.6.0 Verify (${action.toUpperCase()})`,
			meta: `exit ${res.code} · ${res.ms}ms`,
			text: `File: ${rel}\n\n${combined}`
		});
		this.postState();
	}

	async _saveModelConfig(msg) {
		const cfg = vscode.workspace.getConfiguration('bscode.agent');
		const defaults = PROVIDER_DEFAULTS[msg.provider] || PROVIDER_DEFAULTS.offline;
		await cfg.update('provider', msg.provider, vscode.ConfigurationTarget.Global);
		await cfg.update('model', msg.model || defaults.defaultModel, vscode.ConfigurationTarget.Global);
		await cfg.update('baseUrl', msg.baseUrl || defaults.baseUrl, vscode.ConfigurationTarget.Global);
		await cfg.update('sessionBudgetUsd', msg.sessionBudgetUsd || 1.0, vscode.ConfigurationTarget.Global);
		if (msg.apiKey) {
			await this._context.secrets.store(`bscode.agent.apiKey.${msg.provider}`, msg.apiKey);
		}
		this._view?.webview.postMessage({
			type: 'saveStatus',
			text: `Saved ${defaults.label}${msg.apiKey ? ' (API key stored in SecretStorage)' : ''}.`
		});
		this.postState();
	}
}

function activate(context) {
	const output = vscode.window.createOutputChannel('BS Code Agent & Blyx');
	const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 1000);
	statusBar.command = 'bscodeAgent.openStudio';
	statusBar.show();

	const blyxRunStatus = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 999);
	blyxRunStatus.command = 'bscodeAgent.blyxRun';
	blyxRunStatus.text = '$(play) Run Blyx';
	blyxRunStatus.tooltip = 'Run active .blyx file with blyxc 0.6.0';
	blyxRunStatus.show();

	const provider = new BSCodeAgentProvider(context, output, statusBar);
	context.subscriptions.push(
		output,
		statusBar,
		blyxRunStatus,
		vscode.window.registerWebviewViewProvider('bscodeAgent.studioView', provider, {
			webviewOptions: { retainContextWhenHidden: true }
		}),
		vscode.commands.registerCommand('bscodeAgent.openStudio', () => {
			vscode.commands.executeCommand('workbench.view.extension.bscode-agent-container');
		}),
		vscode.commands.registerCommand('bscodeAgent.blyxRun', () => provider.runBlyxAction('run')),
		vscode.commands.registerCommand('bscodeAgent.blyxCheck', () => provider.runBlyxAction('check')),
		vscode.commands.registerCommand('bscodeAgent.blyxBuild', () => provider.runBlyxAction('build')),
		vscode.commands.registerCommand('bscodeAgent.createCheckpoint', () => provider.createManualCheckpoint()),
		vscode.commands.registerCommand('bscodeAgent.initMemory', () => provider.initProjectMemory()),
		vscode.window.onDidChangeActiveTextEditor(() => provider.postState())
	);
}

function deactivate() {}

module.exports = { activate, deactivate };
