import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isMixed, scriptCounts, scriptRatios } from '../src/scripts.ts';
import { mixedOnly, scanPath, scanText, sharesFor } from '../src/locale.ts';

test('counts latin and cyrillic code points', () => {
  const counts = scriptCounts('Hello привет');
  assert.equal(counts.get('latin'), 5);
  assert.equal(counts.get('cyrillic'), 6);
});

test('ignores digits and punctuation', () => {
  const ratios = scriptRatios('123 !!!');
  assert.equal(ratios.size, 0);
});

test('detects a mixed line at the requested ratio', () => {
  assert.equal(isMixed('hello привет', 0.2), true);
  assert.equal(isMixed('hello world', 0.2), false);
});

test('keeps shares above the minimum and sorts by ratio', () => {
  const shares = sharesFor('hello привет', 0.2);
  assert.equal(shares.length, 2);
  assert.ok(shares[0]!.ratio >= shares[1]!.ratio);
});

test('scanText keeps original line numbers', () => {
  const lines = scanText('plain\nhello привет\n', 0.2);
  assert.equal(lines.length, 2);
  assert.equal(lines[1]!.line, 2);
});

test('scanPath reads prompt extensions and ignores others', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'plocale-'));
  try {
    await writeFile(join(dir, 'one.prompt'), 'hello привет\n');
    await writeFile(join(dir, 'two.txt'), 'hello world\n');
    await writeFile(join(dir, 'skip.bin'), 'hello привет\n');
    const reports = await scanPath(dir, 0.2);
    assert.deepEqual(reports.map((report) => report.path), ['one.prompt', 'two.txt']);
    assert.equal(reports[0]!.mixedLines, 1);
    assert.equal(reports[1]!.mixedLines, 0);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('mixedOnly removes files with no mixed lines', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'plocale-'));
  try {
    await writeFile(join(dir, 'mixed.md'), 'hello привет\n');
    await writeFile(join(dir, 'single.md'), 'hello world\n');
    const reports = await scanPath(dir, 0.2);
    const visible = mixedOnly(reports);
    assert.equal(visible.length, 1);
    assert.equal(visible[0]!.path, 'mixed.md');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
