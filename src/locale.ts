import { readdir, readFile, stat } from 'node:fs/promises';
import { basename, dirname, extname, join, relative } from 'node:path';
import { scriptRatios, type ScriptName } from './scripts.ts';

const PROMPT_EXTENSIONS = new Set(['.txt', '.md', '.prompt', '.log']);

export type ScriptShare = {
  script: ScriptName;
  ratio: number;
};

export type LineReport = {
  line: number;
  text: string;
  shares: ScriptShare[];
};

export type FileReport = {
  path: string;
  mixedLines: number;
  lines: LineReport[];
};

export function sharesFor(text: string, minRatio: number): ScriptShare[] {
  const ratios = scriptRatios(text);
  return [...ratios.entries()]
    .filter(([, ratio]) => ratio >= minRatio)
    .map(([script, ratio]) => ({ script, ratio: Number(ratio.toFixed(3)) }))
    .sort((a, b) => b.ratio - a.ratio || a.script.localeCompare(b.script));
}

export function scanText(text: string, minRatio: number): LineReport[] {
  const reports: LineReport[] = [];
  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index] ?? '';
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    const shares = sharesFor(line, minRatio);
    if (shares.length === 0) continue;
    reports.push({ line: index + 1, text: line, shares });
  }
  return reports;
}

export function countMixed(lines: LineReport[]): number {
  return lines.filter((line) => line.shares.length >= 2).length;
}

async function walk(dir: string, found: string[]): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, found);
      continue;
    }
    if (entry.isFile() && PROMPT_EXTENSIONS.has(extname(entry.name).toLowerCase())) {
      found.push(full);
    }
  }
}

export async function collectPromptFiles(root: string): Promise<string[]> {
  const info = await stat(root);
  if (info.isFile()) return [root];
  const found: string[] = [];
  await walk(root, found);
  return found.sort();
}

export async function scanPath(root: string, minRatio: number): Promise<FileReport[]> {
  const info = await stat(root);
  const base = info.isFile() ? dirname(root) : root;
  const files = await collectPromptFiles(root);
  const reports: FileReport[] = [];
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    const lines = scanText(text, minRatio);
    if (lines.length === 0) continue;
    reports.push({
      path: info.isFile() ? basename(file) : relative(base, file),
      mixedLines: countMixed(lines),
      lines,
    });
  }
  return reports.sort((a, b) => a.path.localeCompare(b.path));
}

export function mixedOnly(reports: FileReport[]): FileReport[] {
  return reports
    .map((report) => {
      const lines = report.lines.filter((line) => line.shares.length >= 2);
      return { ...report, mixedLines: lines.length, lines };
    })
    .filter((report) => report.lines.length > 0);
}
