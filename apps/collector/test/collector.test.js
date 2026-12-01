import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { simulatedSample } from '../src/simulate.js';

const collector = fileURLToPath(new URL('../src/index.js', import.meta.url));

test('captures valid samples, handles serial chatter, rejects broken records, and appends', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tideintel-collector-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const output = join(dir, 'nested', 'capture.jsonl');
  const sample = simulatedSample(1);
  const input = [
    'ets Jun 8 2016 00:22:57',
    JSON.stringify({ type: 'device.status', message: 'MPU6050 ready' }),
    JSON.stringify(sample),
    '{broken JSON',
    JSON.stringify({ ...sample, accelMps2: { x: null, y: 0, z: 0 } }),
  ].join('\r\n');
  const run = spawnSync(process.execPath, [collector, '--output', output], { input, encoding: 'utf8' });
  assert.equal(run.status, 1, run.stderr);
  assert.match(run.stderr, /Saved 1 samples.*rejected 2; ignored 2/);
  const saved = JSON.parse(readFileSync(output, 'utf8').trim());
  assert.deepEqual(saved.sample, sample);
  assert.ok(Number.isFinite(Date.parse(saved.receivedAt)));
  const second = spawnSync(process.execPath, [collector, '--output', output], {
    input: `${JSON.stringify(simulatedSample(2))}\n`, encoding: 'utf8',
  });
  assert.equal(second.status, 0, second.stderr);
  assert.equal(readFileSync(output, 'utf8').trim().split('\n').length, 2);
});

test('invalid CLI arguments fail before starting a capture', () => {
  const run = spawnSync(process.execPath, [collector, '--output'], { encoding: 'utf8' });
  assert.equal(run.status, 1);
  assert.match(run.stderr, /Expected --output/);
});
