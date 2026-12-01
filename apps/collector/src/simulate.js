import { once } from 'node:events';
import { setTimeout } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { SCHEMA_VERSION } from '@tideintel/telemetry';

export function simulatedSample(seq) {
  const roll = 30 * Math.sin(seq / 10);
  const pitch = 20 * Math.sin(seq / 15);
  const r = roll * Math.PI / 180;
  const p = pitch * Math.PI / 180;
  const control = (degrees) => Math.abs(degrees) <= 8 ? 0
    : Math.sign(degrees) * Math.min(1, (Math.abs(degrees) - 8) / 27);
  return {
    schemaVersion: SCHEMA_VERSION, type: 'imu.sample', source: 'simulation',
    deviceId: 'simulated-controller', seq, uptimeMs: seq * 100,
    accelMps2: { x: -9.80665 * Math.sin(p), y: 9.80665 * Math.sin(r) * Math.cos(p), z: 9.80665 * Math.cos(r) * Math.cos(p) },
    gyroRadps: { x: 0, y: 0, z: 0 }, temperatureC: 25,
    tiltDeg: { roll, pitch }, controls: { steer: control(roll), throttle: control(-pitch) },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // A finite five-second run makes the complete capture path easy to try.
  for (let seq = 0; seq < 50; seq++) {
    if (!process.stdout.write(`${JSON.stringify(simulatedSample(seq))}\n`)) await once(process.stdout, 'drain');
    await setTimeout(100);
  }
}
