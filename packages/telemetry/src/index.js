export const SCHEMA_VERSION = 1;

const object = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const vector = (value) => object(value) && ['x', 'y', 'z'].every((axis) => finite(value[axis]));
const uint32 = (value) => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;

/** The serial boundary rejects incomplete, incompatible, or nonfinite samples. */
export function validateSample(sample) {
  if (!object(sample)) throw new TypeError('sample must be an object');
  if (sample.schemaVersion !== SCHEMA_VERSION || sample.type !== 'imu.sample') {
    throw new TypeError('expected imu.sample schemaVersion 1');
  }
  if (!['hardware', 'simulation'].includes(sample.source)) throw new TypeError('invalid source');
  if (typeof sample.deviceId !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(sample.deviceId)) {
    throw new TypeError('invalid deviceId');
  }
  if (!uint32(sample.seq) || !uint32(sample.uptimeMs)) throw new TypeError('invalid device counters');
  if (!vector(sample.accelMps2) || !vector(sample.gyroRadps) || !finite(sample.temperatureC)) {
    throw new TypeError('invalid sensor readings');
  }
  if (!object(sample.tiltDeg) || !finite(sample.tiltDeg.roll) || !finite(sample.tiltDeg.pitch)
      || Math.abs(sample.tiltDeg.roll) > 180 || Math.abs(sample.tiltDeg.pitch) > 90) {
    throw new TypeError('invalid tilt');
  }
  if (!object(sample.controls) || !['steer', 'throttle'].every((key) =>
    finite(sample.controls[key]) && Math.abs(sample.controls[key]) <= 1)) {
    throw new TypeError('invalid controls');
  }
  return sample;
}
