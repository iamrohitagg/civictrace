import assert from 'node:assert/strict';
import test from 'node:test';
import { priorityExplanation } from '../src/features/priority';
test('a severe single-citizen report retains urgency and participation alone cannot increase severity', () => {
  assert.match(
    priorityExplanation({
      severity: 'High',
      supporters: 1,
      status: 'Reported',
    }),
    /prompt inspection/,
  );
  assert.match(
    priorityExplanation({
      severity: 'Low',
      supporters: 50,
      status: 'Community confirmed',
    }),
    /routine maintenance/,
  );
});
