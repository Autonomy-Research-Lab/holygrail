import fs from 'fs/promises';
import { createReadStream } from 'fs';
import { glob } from 'glob';
import path from 'path';

export async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch (_) {
    return false;
  }
}

export async function globFiles(pattern, opts = {}) {
  // glob from v10 returns a promise when used as an async function
  return glob(pattern, opts);
}

export async function readFile(filePath, encoding = 'utf8') {
  return fs.readFile(filePath, encoding);
}

export async function listAllCodeFiles(basePath) {
  const patterns = ['**/*.js', '**/*.cjs', '**/*.mjs', '**/*.ts'];
  const ignore = ['**/node_modules/**', '**/dist/**', '**/.git/**', '**/examples/**'];
  const files = new Set();
  for (const p of patterns) {
    const matches = await globFiles(p, { cwd: basePath, nodir: true, ignore });
    for (const m of matches) files.add(path.join(basePath, m));
  }
  return Array.from(files);
}

export async function folderSizeBytes(basePath) {
  let total = 0;
  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else if (e.isFile()) {
        const st = await fs.stat(full);
        total += st.size;
      }
    }
  }
  await walk(basePath);
  return total;
}
