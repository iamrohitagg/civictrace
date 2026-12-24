import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createRequire } from 'node:module';

test('Expo Router can round-trip Hindi, plus signs and spaces after dependency upgrades', () => {
  const load = createRequire(import.meta.url);
  const query = load('query-string') as {
    parse(value: string): Record<string, string>;
    stringify(value: Record<string, string>): string;
  };
  const area = 'दिल्ली + Sector 4';
  assert.equal(query.parse(query.stringify({ area })).area, area);
  assert.equal(query.parse('area=road+works').area, 'road works');
});
