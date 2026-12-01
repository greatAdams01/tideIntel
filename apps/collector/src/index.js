import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { validateSample } from '@tideintel/telemetry';

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('Usage: node apps/collector/src/index.js [--output data/telemetry.jsonl] < samples.jsonl');
  process.exit(0);
}
if (args.length && (args.length !== 2 || args[0] !== '--output' || !args[1])) {
  console.error('Expected --output <file>. Use --help for usage.');
  process.exit(1);
}
const output = resolve(args[1] ?? 'data/telemetry.jsonl');
let accepted = 0;
let rejected = 0;
let ignored = 0;

try {
  mkdirSync(dirname(output), { recursive: true });
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of lines) {
    const trimmed = line.trim();
    // ESP32 ROM boot messages and device diagnostics are not measurements.
    if (!trimmed.startsWith('{')) { ignored++; continue; }
    let sample;
    try {
      sample = JSON.parse(trimmed);
      if (sample.type === 'device.status') {
        console.error(`Device: ${sample.message ?? 'status update'}`);
        ignored++;
        continue;
      }
      validateSample(sample);
    } catch (error) {
      rejected++;
      console.error(`Rejected sample: ${error.message}`);
      continue;
    }
    // Host UTC receipt time is distinct from device uptime; it is not capture time.
    appendFileSync(output, `${JSON.stringify({ receivedAt: new Date().toISOString(), sample })}\n`);
    accepted++;
  }
  console.error(`Saved ${accepted} samples to ${output}; rejected ${rejected}; ignored ${ignored}.`);
  if (rejected > 0) process.exitCode = 1;
} catch (error) {
  console.error(`Collection failed: ${error.message}`);
  process.exitCode = 1;
}
