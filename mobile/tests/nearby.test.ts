import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError } from '../src/api/client';
import { nearbyError, locationMessage } from '../src/features/nearby';

test('location errors distinguish browser, network, session and report service failures', () => {
  const en = (text: string) => text;
  assert.match(locationMessage(1, en), /blocked/);
  assert.match(locationMessage(2, en), /location services/);
  assert.match(locationMessage(3, en), /too long/);
  assert.match(nearbyError(new TypeError(), en), /connection/);
  assert.equal(nearbyError(new ApiError('Sign in', 401), en), 'Sign in');
  assert.match(
    nearbyError(new ApiError('unknown', 500), en),
    /server could not load reports/,
  );
});
