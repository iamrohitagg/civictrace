import assert from 'node:assert/strict';
import test from 'node:test';
import { reviewResult } from '@civictrace/contracts';

test('a split review stays open until two independent votes agree', () => {
  assert.equal(reviewResult('verify', 1), null);
  assert.equal(reviewResult('dispute', 1), null);
  assert.equal(reviewResult('verify', 2), 'Community verified');
  assert.equal(reviewResult('dispute', 2), 'Disputed');
  assert.equal(reviewResult('reopen', 2), 'Reopened');
});
