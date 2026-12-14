#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { buildGs1DigitalLink, parseGs1DigitalLink, validateDppPayload, validateGtin14 } from '../index.mjs';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
  process.stdout.write(`esprpass-validate — EU Digital Product Passport & GS1 Digital Link CLI
Docs & Hosted Resolver: https://esprpass.com/en/

Usage:
  esprpass-validate --gtin 05601234567892
  esprpass-validate --url https://esprpass.com/01/05601234567892/21/SN-001
  esprpass-validate --build --gtin 05601234567892 --serial SN-001 [--batch LOT-1] [--host esprpass.com]
  esprpass-validate --file passport.json
`);
  process.exit(0);
}

const getOpt = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : null;
};

if (args.includes('--build')) {
  const uri = buildGs1DigitalLink({
    host: getOpt('--host') || 'esprpass.com',
    gtin14: getOpt('--gtin'),
    batch: getOpt('--batch'),
    serial: getOpt('--serial'),
  });
  process.stdout.write(`${uri}\n`);
  process.exit(0);
}

const urlArg = getOpt('--url');
if (urlArg) {
  const parsed = parseGs1DigitalLink(urlArg);
  process.stdout.write(`${JSON.stringify(parsed, null, 2)}\n`);
  process.exit(parsed?.validGtin14 ? 0 : 1);
}

const gtinArg = getOpt('--gtin');
if (gtinArg) {
  const ok = validateGtin14(gtinArg);
  process.stdout.write(JSON.stringify({ gtin14: gtinArg, valid: ok }) + '\n');
  process.exit(ok ? 0 : 1);
}

const fileArg = getOpt('--file');
if (fileArg) {
  const payload = JSON.parse(readFileSync(fileArg, 'utf8'));
  const report = validateDppPayload(payload);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  process.exit(report.valid ? 0 : 1);
}

process.stderr.write('Unknown arguments. Run esprpass-validate --help\n');
process.exit(2);
