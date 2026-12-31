import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const FIELDS = ['input', 'output', 'cacheRead', 'cacheWrite'];
const RESULT_KEYS = {
  input: 'inputTokens',
  output: 'outputTokens',
  cacheRead: 'cacheReadInputTokens',
  cacheWrite: 'cacheCreationInputTokens',
};
const REPORT_KEYS = {
  input: 'inputTokens',
  output: 'outputTokens',
  cacheRead: 'cacheReadTokens',
  cacheWrite: 'cacheCreationTokens',
};

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const emptyTokens = () => ({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
const sumTokens = (tokens) => FIELDS.reduce((sum, field) => sum + tokens[field], 0);
const addTokens = (target, extra) => {
  for (const field of FIELDS) target[field] += extra[field];
};

function readTokens(source, keys) {
  if (!isObject(source)) return null;
  const tokens = emptyTokens();
  for (const field of FIELDS) {
    const value = source[keys[field]];
    if (!Number.isSafeInteger(value) || value < 0) return null;
    tokens[field] = value;
  }
  return tokens;
}

/** Returns only usage metadata, or null for an unfinished or invalid result. */
export function parseResult(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(data) || typeof data.is_error !== 'boolean') return null;
  if (typeof data.session_id !== 'string' || !data.session_id) return null;
  if (!isObject(data.modelUsage)) return null;
  const models = new Map();
  let total = 0;
  for (const [model, usage] of Object.entries(data.modelUsage)) {
    const tokens = readTokens(usage, RESULT_KEYS);
    if (!tokens) return null;
    models.set(model, tokens);
    total += sumTokens(tokens);
  }
  return models.size ? { id: data.session_id, failed: data.is_error, models, total } : null;
}

/** Counts each session once. The copy with the most tokens wins. */
export function aggregateResults(texts) {
  const runs = new Map();
  let skipped = 0;
  let duplicates = 0;
  for (const text of texts) {
    const run = parseResult(text);
    if (!run) {
      skipped++;
      continue;
    }
    const known = runs.get(run.id);
    if (known) duplicates++;
    if (!known || run.total > known.total) runs.set(run.id, run);
  }
  const models = new Map();
  const total = emptyTokens();
  let failed = 0;
  for (const run of runs.values()) {
    if (run.failed) failed++;
    for (const [model, tokens] of run.models) {
      if (!models.has(model)) models.set(model, emptyTokens());
      addTokens(models.get(model), tokens);
      addTokens(total, tokens);
    }
  }
  return { runs: runs.size, failed, duplicates, skipped, models, total };
}

/** Reads regular JSON files only, so symbolic links cannot leave the directory. */
export function readResultTexts(directory) {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw new Error('Cannot read the Opus result directory.');
  }
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => {
      try {
        return readFileSync(join(directory, entry.name), 'utf8');
      } catch {
        return '';
      }
    });
}

const count = (value) => value.toLocaleString('en-US');
const tokenLine = (label, tokens) =>
  `${label}: input ${count(tokens.input)} | output ${count(tokens.output)} | cache read ${count(tokens.cacheRead)} | cache write ${count(tokens.cacheWrite)} | total ${count(sumTokens(tokens))}`;

export function formatResults(summary) {
  return [
    'Opus result files (this project only)',
    `Runs: ${summary.runs} | failed: ${summary.failed} | duplicates ignored: ${summary.duplicates} | unfinished or invalid skipped: ${summary.skipped}`,
    ...[...summary.models].sort(([a], [b]) => a.localeCompare(b)).map(([model, tokens]) => tokenLine(model, tokens)),
    tokenLine('Total', summary.total),
    'Excludes Claude session reports. Does not show subscription limits.',
  ].join('\n');
}

/** Matches the directory names that Claude Code uses for project sessions. */
export const encodeProject = (cwd) => cwd.replace(/[^a-zA-Z0-9]/g, '-');

/** Selects exact project rows, even if the ccusage filter returns more. */
export function selectProject(report, project) {
  let rows;
  if (Array.isArray(report) && report.length === 0) rows = [];
  else if (isObject(report?.projects)) {
    rows = Object.hasOwn(report.projects, project) ? report.projects[project] : [];
  } else if (Array.isArray(report?.daily)) {
    if (report.daily.some((row) => typeof row?.project !== 'string')) {
      throw new Error('ccusage did not identify the project of each row.');
    }
    rows = report.daily.filter((row) => row.project === project);
  }
  if (!Array.isArray(rows)) throw new Error('ccusage returned an unexpected report format.');
  const total = emptyTokens();
  let cost = 0;
  for (const row of rows) {
    const tokens = readTokens(row, REPORT_KEYS);
    if (!tokens) throw new Error('ccusage returned unexpected token fields.');
    addTokens(total, tokens);
    cost = cost !== null && Number.isFinite(row.totalCost) ? cost + row.totalCost : null;
  }
  return { days: new Set(rows.map((row) => row.date)).size, total, cost };
}

export function readClaudeUsage(cwd, run = execFileSync) {
  const project = encodeProject(cwd);
  // The equals sign is necessary because an encoded absolute path starts with a hyphen.
  const args = ['claude', 'daily', '--json', '--offline', '--instances', `--project=${project}`];
  let output;
  try {
    output = run(join(ROOT, 'node_modules', '.bin', 'ccusage'), args, {
      cwd,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch (error) {
    // Do not include the original error. It can contain private paths or report data.
    throw new Error(
      error?.code === 'ENOENT'
        ? 'ccusage is not installed. Run npm ci.'
        : `ccusage failed (${error?.code ?? `exit ${error?.status ?? 'unknown'}`}).`,
    );
  }
  let report;
  try {
    report = JSON.parse(output);
  } catch {
    throw new Error('ccusage did not return valid JSON.');
  }
  return selectProject(report, project);
}

export function formatClaude(summary) {
  const lines = ['Claude sessions (this project only, offline)'];
  if (!summary.days) lines.push('No sessions found for this project.');
  else {
    lines.push(`Active days: ${summary.days}`, tokenLine('Total', summary.total));
    if (summary.cost !== null) lines.push(`Estimated API cost: $${summary.cost.toFixed(2)} (not a subscription charge)`);
  }
  lines.push('Excludes Opus result files. Does not show subscription limits.');
  return lines.join('\n');
}

export function main(args) {
  if (args.length === 0) {
    return formatResults(aggregateResults(readResultTexts(join(ROOT, '.tmp', 'opus'))));
  }
  if (args.length === 1 && args[0] === '--claude') return formatClaude(readClaudeUsage(process.cwd()));
  throw new Error('Usage: node scripts/usage.mjs [--claude]');
}

if (import.meta.main) {
  try {
    console.log(main(process.argv.slice(2)));
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Usage report failed.');
    process.exitCode = 1;
  }
}
