'use strict';

const http = require('http');
const https = require('https');

const PROVIDER_DEFAULTS = {
	offline: {
		label: 'BS Code Local Engine (Free · Offline)',
		defaultModel: 'bscode-local-engine',
		baseUrl: '',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: false,
		free: true
	},
	pollinations: {
		label: 'Pollinations AI (Free · No API Key)',
		defaultModel: 'openai',
		baseUrl: 'https://text.pollinations.ai/openai',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: false,
		free: true
	},
	ollama: {
		label: 'Ollama (Free · Local)',
		defaultModel: 'qwen2.5-coder:14b',
		baseUrl: 'http://localhost:11434/v1',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: false,
		free: true
	},
	lmstudio: {
		label: 'LM Studio (Free · Local)',
		defaultModel: 'devstral-small-2505',
		baseUrl: 'http://localhost:1234/v1',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: false,
		free: true
	},
	'openrouter-free': {
		label: 'OpenRouter Free Tier ($0.00)',
		defaultModel: 'qwen/qwen3-coder:free',
		baseUrl: 'https://openrouter.ai/api/v1',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: true,
		free: true
	},
	groq: {
		label: 'Groq Free Tier (Ultra-Fast $0.00)',
		defaultModel: 'llama-3.3-70b-versatile',
		baseUrl: 'https://api.groq.com/openai/v1',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: true,
		free: true
	},
	gemini: {
		label: 'Google Gemini Free Tier ($0.00)',
		defaultModel: 'gemini-2.5-flash',
		baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: true,
		free: true
	},
	huggingface: {
		label: 'Hugging Face Free Inference ($0.00)',
		defaultModel: 'Qwen/Qwen2.5-Coder-32B-Instruct',
		baseUrl: 'https://router.huggingface.co/v1',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: true,
		free: true
	},
	openrouter: {
		label: 'OpenRouter (BYOK Frontier)',
		defaultModel: 'anthropic/claude-sonnet-4.5',
		baseUrl: 'https://openrouter.ai/api/v1',
		inputPer1M: 3.0,
		outputPer1M: 15.0,
		requiresKey: true,
		free: false
	},
	openai: {
		label: 'OpenAI (BYOK)',
		defaultModel: 'gpt-4.1',
		baseUrl: 'https://api.openai.com/v1',
		inputPer1M: 2.0,
		outputPer1M: 8.0,
		requiresKey: true,
		free: false
	},
	anthropic: {
		label: 'Anthropic (BYOK)',
		defaultModel: 'claude-sonnet-4-5',
		baseUrl: 'https://api.anthropic.com/v1',
		inputPer1M: 3.0,
		outputPer1M: 15.0,
		requiresKey: true,
		free: false
	},
	custom: {
		label: 'Custom OpenAI-Compatible',
		defaultModel: 'custom-model',
		baseUrl: 'http://localhost:8000/v1',
		inputPer1M: 0,
		outputPer1M: 0,
		requiresKey: false,
		free: true
	}
};

const FREE_MODEL_PRESETS = [
	{ name: 'BS Code Local (Offline · No Key)', provider: 'offline', model: 'bscode-local-engine', baseUrl: '', badge: 'FREE · NO KEY' },
	{ name: 'Pollinations Qwen Coder (Cloud · No Key)', provider: 'pollinations', model: 'qwen-coder', baseUrl: 'https://text.pollinations.ai/openai', badge: 'FREE · NO KEY' },
	{ name: 'Pollinations DeepSeek (Cloud · No Key)', provider: 'pollinations', model: 'deepseek', baseUrl: 'https://text.pollinations.ai/openai', badge: 'FREE · NO KEY' },
	{ name: 'Ollama Qwen2.5-Coder 14B (Local)', provider: 'ollama', model: 'qwen2.5-coder:14b', baseUrl: 'http://localhost:11434/v1', badge: 'FREE · LOCAL' },
	{ name: 'Ollama DeepSeek-R1 8B (Local)', provider: 'ollama', model: 'deepseek-r1:8b', baseUrl: 'http://localhost:11434/v1', badge: 'FREE · LOCAL' },
	{ name: 'OpenRouter Qwen3 Coder (:free)', provider: 'openrouter-free', model: 'qwen/qwen3-coder:free', baseUrl: 'https://openrouter.ai/api/v1', badge: 'FREE TIER' },
	{ name: 'OpenRouter DeepSeek R1 (:free)', provider: 'openrouter-free', model: 'deepseek/deepseek-r1:free', baseUrl: 'https://openrouter.ai/api/v1', badge: 'FREE TIER' },
	{ name: 'OpenRouter Devstral Small (:free)', provider: 'openrouter-free', model: 'mistralai/devstral-small:free', baseUrl: 'https://openrouter.ai/api/v1', badge: 'FREE TIER' },
	{ name: 'Groq Llama 3.3 70B (Fast Free)', provider: 'groq', model: 'llama-3.3-70b-versatile', baseUrl: 'https://api.groq.com/openai/v1', badge: 'FREE TIER' },
	{ name: 'Gemini 2.5 Flash (Free Tier)', provider: 'gemini', model: 'gemini-2.5-flash', baseUrl: 'https://generativelanguage.googleapis.com/v1beta', badge: 'FREE TIER' },
	{ name: 'HF Qwen2.5-Coder 32B (Free)', provider: 'huggingface', model: 'Qwen/Qwen2.5-Coder-32B-Instruct', baseUrl: 'https://router.huggingface.co/v1', badge: 'FREE TIER' }
];

const GUARDRAIL_RULES = [
	{
		id: 'destructive-rm',
		severity: 'BLOCKED',
		pattern: /\brm\s+-[a-zA-Z]*r[a-zA-Z]*f\b|\brm\s+-rf\s+\/|\bmkfs\b|\bdd\s+if=/i,
		reason: 'Destructive recursive deletion or raw disk write detected.'
	},
	{
		id: 'remote-pipe-exec',
		severity: 'BLOCKED',
		pattern: /\b(curl|wget)\b[^|]*\|\s*(sh|bash|zsh|python|node|perl)\b/i,
		reason: 'Remote script piped directly into an interpreter (supply-chain / prompt-injection risk).'
	},
	{
		id: 'credential-exfil',
		severity: 'BLOCKED',
		pattern: /(~\/\.ssh|\/etc\/shadow|\/opt\/antigravity\/tokens|\.aws\/credentials|\.npmrc).*(curl|wget|nc|ncat|base64|cat)/i,
		reason: 'Potential credential or private key exfiltration pattern detected.'
	},
	{
		id: 'privilege-escalation',
		severity: 'WARN',
		pattern: /\bsudo\b|\bchmod\s+777\b|\bchown\s+-R\s+root\b/i,
		reason: 'Elevated privilege or overly permissive file mode change.'
	},
	{
		id: 'force-git-mutation',
		severity: 'WARN',
		pattern: /\bgit\s+(reset\s+--hard|clean\s+-fd|push\s+(--force|-f))\b/i,
		reason: 'Irreversible Git history or working-tree mutation.'
	},
	{
		id: 'secret-env-read',
		severity: 'WARN',
		pattern: /\b(printenv|env)\b|\bcat\s+[^\n]*\.env\b/i,
		reason: 'Reads environment secrets or .env files.'
	}
];

function estimateTokens(text) {
	if (!text) {
		return 0;
	}
	return Math.max(1, Math.ceil(String(text).length / 4));
}

function estimateCostUsd(providerId, inputTokens, outputTokens) {
	const cfg = PROVIDER_DEFAULTS[providerId] || PROVIDER_DEFAULTS.offline;
	return ((inputTokens / 1e6) * cfg.inputPer1M) + ((outputTokens / 1e6) * cfg.outputPer1M);
}

function inspectCommandSafety(command) {
	const trimmed = String(command || '').trim();
	if (!trimmed) {
		return { verdict: 'SAFE', rules: [] };
	}
	const hits = [];
	for (const rule of GUARDRAIL_RULES) {
		if (rule.pattern.test(trimmed)) {
			hits.push({ id: rule.id, severity: rule.severity, reason: rule.reason });
		}
	}
	if (hits.some(h => h.severity === 'BLOCKED')) {
		return { verdict: 'BLOCKED', rules: hits };
	}
	if (hits.some(h => h.severity === 'WARN')) {
		return { verdict: 'WARN', rules: hits };
	}
	return { verdict: 'SAFE', rules: [] };
}

function parseProposedEdits(markdownText) {
	const edits = [];
	const regex = /```file:([^\n\r]+)\r?\n([\s\S]*?)```/g;
	let match;
	while ((match = regex.exec(markdownText)) !== null) {
		const relPath = match[1].trim();
		const content = match[2];
		if (relPath) {
			edits.push({ path: relPath, content });
		}
	}
	return edits;
}

function httpJsonRequest(urlString, headers, bodyObj, timeoutMs = 45000) {
	return new Promise((resolve, reject) => {
		let parsed;
		try {
			parsed = new URL(urlString);
		} catch (err) {
			return reject(new Error(`Invalid endpoint URL: ${urlString}`));
		}
		const isHttps = parsed.protocol === 'https:';
		const lib = isHttps ? https : http;
		const payload = JSON.stringify(bodyObj);
		const req = lib.request({
			hostname: parsed.hostname,
			port: parsed.port || (isHttps ? 443 : 80),
			path: parsed.pathname + parsed.search,
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Content-Length': Buffer.byteLength(payload),
				...headers
			},
			timeout: timeoutMs
		}, res => {
			let raw = '';
			res.on('data', chunk => { raw += chunk.toString('utf8'); });
			res.on('end', () => {
				if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
					try {
						resolve(JSON.parse(raw));
					} catch (e) {
						reject(new Error(`Invalid JSON response (${res.statusCode}): ${raw.slice(0, 300)}`));
					}
				} else {
					reject(new Error(`HTTP ${res.statusCode}: ${raw.slice(0, 400)}`));
				}
			});
		});
		req.on('timeout', () => {
			req.destroy();
			reject(new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s`));
		});
		req.on('error', reject);
		req.write(payload);
		req.end();
	});
}

async function callModelProvider({ provider, model, baseUrl, apiKey, systemPrompt, userPrompt }) {
	const cfg = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.offline;
	const resolvedBase = (baseUrl || cfg.baseUrl || '').replace(/\/+$/, '');
	const resolvedModel = model || cfg.defaultModel;

	if (provider === 'anthropic') {
		if (!apiKey) {
			throw new Error('Anthropic API key is required. Save your key in Provider Settings or switch to Offline / Ollama.');
		}
		const data = await httpJsonRequest(`${resolvedBase}/messages`, {
			'x-api-key': apiKey,
			'anthropic-version': '2023-06-01'
		}, {
			model: resolvedModel,
			max_tokens: 2048,
			system: systemPrompt,
			messages: [{ role: 'user', content: userPrompt }]
		});
		const text = (data.content || []).map(c => c.text || '').join('\n');
		return {
			text,
			inputTokens: data.usage?.input_tokens || estimateTokens(systemPrompt + userPrompt),
			outputTokens: data.usage?.output_tokens || estimateTokens(text)
		};
	}

	if (provider === 'gemini') {
		if (!apiKey) {
			throw new Error('Google Gemini API key is required. Save your key in Provider Settings or switch to Offline / Ollama.');
		}
		const endpoint = `${resolvedBase}/models/${encodeURIComponent(resolvedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
		const data = await httpJsonRequest(endpoint, {}, {
			systemInstruction: { parts: [{ text: systemPrompt }] },
			contents: [{ role: 'user', parts: [{ text: userPrompt }] }]
		});
		const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('\n');
		return {
			text,
			inputTokens: data.usageMetadata?.promptTokenCount || estimateTokens(systemPrompt + userPrompt),
			outputTokens: data.usageMetadata?.candidatesTokenCount || estimateTokens(text)
		};
	}

	// OpenAI-compatible path: ollama, lmstudio, openrouter, openai, custom
	if (cfg.requiresKey && !apiKey) {
		throw new Error(`${cfg.label} requires an API key. Save your key in Provider Settings or switch to Offline / Ollama.`);
	}
	const headers = {};
	if (apiKey) {
		headers['Authorization'] = `Bearer ${apiKey}`;
	}
	if (provider === 'openrouter' || provider === 'openrouter-free') {
		headers['HTTP-Referer'] = 'https://github.com/Rahulchaube1/Bcode';
		headers['X-Title'] = 'BS Code Agentic Studio';
	}
	const data = await httpJsonRequest(`${resolvedBase}/chat/completions`, headers, {
		model: resolvedModel,
		temperature: 0.2,
		messages: [
			{ role: 'system', content: systemPrompt },
			{ role: 'user', content: userPrompt }
		]
	});
	const text = data.choices?.[0]?.message?.content || '';
	return {
		text,
		inputTokens: data.usage?.prompt_tokens || estimateTokens(systemPrompt + userPrompt),
		outputTokens: data.usage?.completion_tokens || estimateTokens(text)
	};
}

function runOfflineAssistant({ mode, prompt, pinnedContexts, activeFile, workspaceRoot }) {
	const lower = prompt.toLowerCase();
	const fileSummary = pinnedContexts.length
		? pinnedContexts.map(f => `- \`${f.relPath}\` (${f.lines} lines, ~${f.tokens} tokens)`).join('\n')
		: '- *(No files pinned yet — click **Pin Active File** to attach exact context)*';

	if (mode === 'spec') {
		const slug = prompt.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36) || 'feature-spec';
		const specPath = `.bscode/specs/${slug}.md`;
		const specContent = [
			`# BS Code Implementation Spec: ${prompt.trim()}`,
			'',
			'## 1. Goal & Scope',
			`- Request: ${prompt.trim()}`,
			'- Mode: Spec-First (prevents "almost-right" silent scope creep).',
			'',
			'## 2. Grounded Context Files',
			fileSummary,
			'',
			'## 3. Planned Step-by-Step Changes',
			'1. Capture automatic checkpoint before touching files (`.bscode/checkpoints/`).',
			'2. Implement minimal, scoped change matching existing architecture.',
			'3. Run automated verification (`blyxc check` / `blyxc run` / test suite).',
			'4. Review side-by-side diff before finalizing.',
			'',
			'## 4. Verification & Guardrail Checklist',
			'- [ ] Zero unintended file modifications outside scope',
			'- [ ] Compiler / syntax check passes with exit code 0',
			'- [ ] Checkpoint verified for 1-click rollback',
			''
		].join('\n');

		return {
			text: [
				`### Spec-First Plan Generated (Offline Local Engine — $0.00)`,
				'',
				`I prepared a structured specification before modifying any source code so you stay 100% in control of scope:`,
				'',
				`**Context Analyzed (${pinnedContexts.reduce((s, f) => s + f.tokens, 0)} tokens):**`,
				fileSummary,
				'',
				`You can preview or save this spec to \`${specPath}\` using the proposed change card below, or switch Provider to **Ollama / OpenRouter / OpenAI / Anthropic / Gemini** for full generative code synthesis.`,
				'',
				`\`\`\`file:${specPath}`,
				specContent,
				'```'
			].join('\n'),
			inputTokens: estimateTokens(prompt) + pinnedContexts.reduce((s, f) => s + f.tokens, 0),
			outputTokens: estimateTokens(specContent)
		};
	}

	if (mode === 'review' || lower.includes('audit') || lower.includes('review') || lower.includes('bug')) {
		const findings = [];
		for (const ctx of pinnedContexts) {
			const content = ctx.content || '';
			if (/TODO|FIXME|HACK/i.test(content)) {
				findings.push(`- **${ctx.relPath}**: Contains \`TODO\` / \`FIXME\` / \`HACK\` markers.`);
			}
			if (/eval\s*\(|child_process\.exec\(/i.test(content)) {
				findings.push(`- **${ctx.relPath}**: Dynamic \`eval()\` or shell \`exec()\` detected — verify input sanitization.`);
			}
			if (ctx.lines > 400) {
				findings.push(`- **${ctx.relPath}**: Large file (${ctx.lines} lines, ~${ctx.tokens} tokens) — consider splitting to avoid context rot.`);
			}
		}
		if (findings.length === 0) {
			findings.push('- No high-risk static anti-patterns found in the currently pinned files.');
		}
		const text = [
			`### Read-Only Code Review & Context Audit (Offline Local Engine — $0.00)`,
			'',
			`**Inspected Files:**`,
			fileSummary,
			'',
			`**Static Review Findings:**`,
			...findings,
			'',
			`**Next Step:** Click **Verify Blyx** to run \`blyxc check\` & \`blyxc run\` on the active \`.blyx\` buffer, or connect Ollama / any BYOK provider for deep semantic review.`
		].join('\n');
		return {
			text,
			inputTokens: estimateTokens(prompt) + pinnedContexts.reduce((s, f) => s + f.tokens, 0),
			outputTokens: estimateTokens(text)
		};
	}

	// Agent (Guarded) offline response
	const targetHint = activeFile ? `Active file: \`${activeFile}\`` : `Workspace: \`${workspaceRoot}\``;
	const text = [
		`### BS Code Guarded Agent Ready (Offline Local Engine — $0.00)`,
		'',
		`${targetHint}`,
		'',
		`**Exact Context Budget (${pinnedContexts.reduce((s, f) => s + f.tokens, 0)} tokens across ${pinnedContexts.length} files):**`,
		fileSummary,
		'',
		`**What works 100% locally right now (Zero API Key):**`,
		`1. **Spec-First Mode** — switch to \`Spec\` to draft a structured \`.bscode/specs/*.md\` plan.`,
		`2. **1-Click Checkpoints & Diff Rollback** — click **+ Checkpoint** to snapshot files and restore any state instantly.`,
		`3. **Command Security Guardrail** — test any shell command in the Guardrail bar before running it.`,
		`4. **Blyx Native Verify Loop** — click **Run Blyx** / **Check Blyx** / **Build Native** to run \`blyxc 0.6.0\` directly.`,
		`5. **Live LLM Coding** — pick **Ollama (Local)** or add any **OpenRouter / OpenAI / Anthropic / Gemini** key in **Models** to generate multi-file edits with automatic checkpoints and side-by-side diffs.`
	].join('\n');

	return {
		text,
		inputTokens: estimateTokens(prompt) + pinnedContexts.reduce((s, f) => s + f.tokens, 0),
		outputTokens: estimateTokens(text)
	};
}

module.exports = {
	PROVIDER_DEFAULTS,
	FREE_MODEL_PRESETS,
	estimateTokens,
	estimateCostUsd,
	inspectCommandSafety,
	parseProposedEdits,
	callModelProvider,
	runOfflineAssistant
};
