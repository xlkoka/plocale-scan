import { parseArgs } from 'node:util';
import { mixedOnly, scanPath } from './locale.ts';

const HELP = `Usage: plocale <path> [options]

Options:
  --min-ratio <n>  Minimum script share per line (default: 0.2)
  --all            Include single-script lines
  --json           Emit JSON instead of text
  --help           Show this message
`;

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

async function main(): Promise<void> {
  const parsed = parseArgs({
    allowPositionals: true,
    options: {
      'min-ratio': { type: 'string', default: '0.2' },
      all: { type: 'boolean', default: false },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', default: false },
    },
  });
  if (parsed.values.help) {
    process.stdout.write(HELP);
    return;
  }
  const target = parsed.positionals[0];
  if (!target) fail('missing path\n\n' + HELP);
  const minRatio = Number(parsed.values['min-ratio']);
  if (!Number.isFinite(minRatio) || minRatio < 0 || minRatio > 1) {
    fail('--min-ratio must be between 0 and 1');
  }
  const reports = await scanPath(target, minRatio);
  const visible = parsed.values.all ? reports : mixedOnly(reports);
  if (parsed.values.json) {
    process.stdout.write(JSON.stringify({ files: visible }, null, 2) + '\n');
    return;
  }
  if (visible.length === 0) {
    process.stdout.write('no matching lines\n');
    return;
  }
  for (const report of visible) {
    process.stdout.write(`${report.path}\n`);
    for (const line of report.lines) {
      const shares = line.shares
        .map((share) => `${share.script} ${share.ratio.toFixed(3)}`)
        .join(', ');
      process.stdout.write(`  ${line.line}: [${shares}] ${line.text}\n`);
    }
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  fail(message);
});
