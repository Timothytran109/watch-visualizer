import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
// @ts-ignore The command line script is plain JavaScript without declarations.
import { aggregateResults, encodeProject, formatClaude, formatResults, main, readClaudeUsage, readResultTexts, selectProject } from '../scripts/usage.mjs';

const MODEL = 'claude-opus-5-6';
const usage = (output: number) => ({
  inputTokens: 2,
  outputTokens: output,
  cacheReadInputTokens: 30,
  cacheCreationInputTokens: 40,
});
const result = (id: string, output: number, extra: object = {}) =>
  JSON.stringify({ is_error: false, session_id: id, result: 'PRIVATE', modelUsage: { [MODEL]: usage(output) }, ...extra });
const row = (extra: object = {}) => ({
  date: '2026-01-01',
  inputTokens: 1,
  outputTokens: 2,
  cacheReadTokens: 3,
  cacheCreationTokens: 4,
  totalCost: 0.5,
  ...extra,
});

test('usage totals combine runs and models', () => {
  const summary = aggregateResults([
    result('a', 100),
    result('b', 200, { is_error: true, modelUsage: { [MODEL]: usage(200), other: usage(5) } }),
  ]);
  assert.equal(summary.runs, 2);
  assert.equal(summary.failed, 1);
  assert.deepEqual(summary.models.get(MODEL), { input: 4, output: 300, cacheRead: 60, cacheWrite: 80 });
  assert.deepEqual(summary.total, { input: 6, output: 305, cacheRead: 90, cacheWrite: 120 });
});

test('usage totals count each session once and keep the fullest copy', () => {
  for (const outputs of [[100, 150], [150, 100]]) {
    const summary = aggregateResults(outputs.map((output) => result('a', output)));
    assert.equal(summary.runs, 1);
    assert.equal(summary.duplicates, 1);
    assert.equal(summary.total.output, 150);
  }
});

test('usage totals skip unfinished and invalid results', () => {
  const summary = aggregateResults([
    '',
    '{"is_error":false',
    'null',
    '[]',
    result('', 1),
    result('a', 1, { is_error: undefined }),
    result('b', 1, { modelUsage: {} }),
    result('c', -1),
    result('d', 1, { modelUsage: { [MODEL]: { inputTokens: 1 } } }),
  ]);
  assert.equal(summary.skipped, 9);
  assert.equal(summary.runs, 0);
});

test('usage summary omits session identifiers and result text', () => {
  const text = formatResults(aggregateResults([result('secret-session', 1000)]));
  assert.match(text, /output 1,000/);
  assert.doesNotMatch(text, /PRIVATE|secret-session/);
});

test('usage reader accepts only regular JSON files and a missing directory', () => {
  const directory = mkdtempSync(join(tmpdir(), 'vellune-usage-'));
  try {
    const results = join(directory, 'opus');
    assert.deepEqual(readResultTexts(results), []);
    mkdirSync(join(results, 'nested.json'), { recursive: true });
    writeFileSync(join(results, 'a.json'), result('a', 1));
    writeFileSync(join(results, 'notes.txt'), 'PRIVATE');
    writeFileSync(join(directory, 'outside.json'), result('b', 1));
    symlinkSync(join(directory, 'outside.json'), join(results, 'link.json'));
    assert.deepEqual(readResultTexts(results), [result('a', 1)]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('Claude usage runs offline for the exact encoded project', () => {
  const cwd = '/tmp/watch proj/.tmp/task_1';
  const project = '-tmp-watch-proj--tmp-task-1';
  assert.equal(encodeProject(cwd), project);
  let received: string[] = [];
  const summary = readClaudeUsage(cwd, (_file: string, args: string[]) => {
    received = args;
    return JSON.stringify({ projects: { [project]: [row()], [`${project}-other`]: [row({ inputTokens: 999 })] } });
  });
  assert.deepEqual(received.slice(0, 2), ['claude', 'daily']);
  assert.ok(received.includes('--offline'));
  assert.ok(received.includes(`--project=${project}`));
  assert.deepEqual(summary, { days: 1, total: { input: 1, output: 2, cacheRead: 3, cacheWrite: 4 }, cost: 0.5 });
  assert.match(formatClaude(summary), /total 10\n.*\$0\.50/);
});

test('Claude usage handles empty reports and rejects unidentified rows', () => {
  for (const report of [[], { daily: [] }, { projects: {} }, { projects: { other: [row()] } }]) {
    assert.equal(selectProject(report, 'mine').days, 0);
  }
  assert.equal(selectProject({ daily: [row({ project: 'mine' }), row({ project: 'mine-2' })] }, 'mine').total.input, 1);
  assert.throws(() => selectProject({ daily: [row()] }, 'mine'), /identify the project/);
  assert.throws(() => selectProject({}, 'mine'), /unexpected report format/);
  assert.throws(() => selectProject({ projects: { mine: [{}] } }, 'mine'), /unexpected token fields/);
});

test('Claude usage errors do not expose command output', () => {
  assert.throws(
    () => readClaudeUsage('/tmp/mine', () => { throw Object.assign(new Error('PRIVATE'), { status: 1 }); }),
    { message: 'ccusage failed (exit 1).' },
  );
  assert.throws(
    () => readClaudeUsage('/tmp/mine', () => { throw Object.assign(new Error('PRIVATE'), { code: 'ENOENT' }); }),
    { message: 'ccusage is not installed. Run npm ci.' },
  );
  assert.throws(() => readClaudeUsage('/tmp/mine', () => 'PRIVATE'), { message: 'ccusage did not return valid JSON.' });
  assert.throws(() => main(['--unknown']), /Usage:/);
});
