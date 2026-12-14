'use strict';

const fs = require('fs');
const path = require('path');

function getCheckpointsRoot(workspaceRoot) {
	return path.join(workspaceRoot, '.bscode', 'checkpoints');
}

function ensureDir(dirPath) {
	fs.mkdirSync(dirPath, { recursive: true });
}

function safeRelPath(workspaceRoot, filePath) {
	const abs = path.isAbsolute(filePath) ? filePath : path.resolve(workspaceRoot, filePath);
	const rel = path.relative(workspaceRoot, abs);
	if (rel.startsWith('..') || path.isAbsolute(rel)) {
		throw new Error(`Path escapes workspace: ${filePath}`);
	}
	return { abs, rel };
}

function createCheckpoint(workspaceRoot, label, relPaths) {
	const root = getCheckpointsRoot(workspaceRoot);
	const id = `cp-${Date.now()}`;
	const cpDir = path.join(root, id);
	const filesDir = path.join(cpDir, 'files');
	ensureDir(filesDir);

	const manifestFiles = [];
	const seen = new Set();
	for (const rawPath of relPaths) {
		if (!rawPath) {
			continue;
		}
		const { abs, rel } = safeRelPath(workspaceRoot, rawPath);
		if (seen.has(rel)) {
			continue;
		}
		seen.add(rel);
		const existed = fs.existsSync(abs) && fs.statSync(abs).isFile();
		if (existed) {
			const dest = path.join(filesDir, rel);
			ensureDir(path.dirname(dest));
			fs.copyFileSync(abs, dest);
		}
		manifestFiles.push({ rel, existed });
	}

	const manifest = {
		id,
		label: label || 'Manual checkpoint',
		createdAt: new Date().toISOString(),
		files: manifestFiles
	};
	fs.writeFileSync(path.join(cpDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
	return manifest;
}

function listCheckpoints(workspaceRoot, limit = 20) {
	const root = getCheckpointsRoot(workspaceRoot);
	if (!fs.existsSync(root)) {
		return [];
	}
	const entries = fs.readdirSync(root, { withFileTypes: true })
		.filter(e => e.isDirectory() && e.name.startsWith('cp-'))
		.map(e => {
			const manifestPath = path.join(root, e.name, 'manifest.json');
			if (!fs.existsSync(manifestPath)) {
				return null;
			}
			try {
				return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
			} catch {
				return null;
			}
		})
		.filter(Boolean)
		.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
	return entries.slice(0, limit);
}

function restoreCheckpoint(workspaceRoot, checkpointId) {
	const cpDir = path.join(getCheckpointsRoot(workspaceRoot), checkpointId);
	const manifestPath = path.join(cpDir, 'manifest.json');
	if (!fs.existsSync(manifestPath)) {
		throw new Error(`Checkpoint not found: ${checkpointId}`);
	}
	const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
	let restoredCount = 0;
	for (const item of manifest.files || []) {
		const { abs } = safeRelPath(workspaceRoot, item.rel);
		if (item.existed) {
			const backup = path.join(cpDir, 'files', item.rel);
			if (fs.existsSync(backup)) {
				ensureDir(path.dirname(abs));
				fs.copyFileSync(backup, abs);
				restoredCount++;
			}
		} else if (fs.existsSync(abs)) {
			fs.unlinkSync(abs);
			restoredCount++;
		}
	}
	return { id: checkpointId, label: manifest.label, restoredCount };
}

function getCheckpointFilePath(workspaceRoot, checkpointId, relPath) {
	return path.join(getCheckpointsRoot(workspaceRoot), checkpointId, 'files', relPath);
}

function appendAuditLog(workspaceRoot, entry) {
	const dir = path.join(workspaceRoot, '.bscode');
	ensureDir(dir);
	const logPath = path.join(dir, 'audit.log');
	const record = { ts: new Date().toISOString(), ...entry };
	fs.appendFileSync(logPath, JSON.stringify(record) + '\n', 'utf8');
	return record;
}

function readAuditLog(workspaceRoot, limit = 30) {
	const logPath = path.join(workspaceRoot, '.bscode', 'audit.log');
	if (!fs.existsSync(logPath)) {
		return [];
	}
	const lines = fs.readFileSync(logPath, 'utf8').trim().split('\n').filter(Boolean);
	return lines.slice(-limit).reverse().map(line => {
		try {
			return JSON.parse(line);
		} catch {
			return { ts: '', action: 'log', detail: line };
		}
	});
}

module.exports = {
	createCheckpoint,
	listCheckpoints,
	restoreCheckpoint,
	getCheckpointFilePath,
	appendAuditLog,
	readAuditLog,
	safeRelPath
};
