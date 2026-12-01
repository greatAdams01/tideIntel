import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSample } from '../src/index.js';
import { simulatedSample } from '../../../apps/collector/src/simulate.js';

test('all simulator samples conform to the device contract', () => {
  for (let seq = 0; seq < 50; seq++) {
    const sample = simulatedSample(seq);
    assert.equal(validateSample(sample), sample);
  }
});

test('rejects incompatible versions, incomplete readings and invalid values', () => {
  const mutations = [
    (s) => { s.schemaVersion = 2; },
    (s) => { s.source = 'unknown'; },
    (s) => { s.deviceId = ''; },
    (s) => { s.seq = -1; },
    (s) => { s.uptimeMs = 0x100000000; },
    (s) => { s.seq = 1.5; },
    (s) => { s.accelMps2.x = NaN; },
    (s) => { delete s.gyroRadps.z; },
    (s) => { s.temperatureC = Infinity; },
    (s) => { s.tiltDeg.pitch = 91; },
    (s) => { s.controls.steer = 1.1; },
  ];
  for (const mutate of mutations) {
    const sample = simulatedSample(0);
    mutate(sample);
    assert.throws(() => validateSample(sample), TypeError);
  }
  for (const sample of [null, [], 'invalid']) assert.throws(() => validateSample(sample), TypeError);
});

test('accepts hardware samples and counter rollover boundaries', () => {
  const sample = simulatedSample(0);
  sample.source = 'hardware';
  sample.deviceId = 'esp32-aabbccddeeff';
  sample.seq = 0xffffffff;
  sample.uptimeMs = 0xffffffff;
  assert.equal(validateSample(sample), sample);
  sample.seq = 0;
  sample.uptimeMs = 0;
  assert.equal(validateSample(sample), sample);
});
