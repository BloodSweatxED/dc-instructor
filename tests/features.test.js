import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RELEASED, shows } from '../src/lib/features.js';

test('a feature in testing shows only with the review link', () => {
  for (const [feature, released] of Object.entries(RELEASED)) {
    assert.equal(shows(feature, false), released, feature);
    assert.equal(shows(feature, true), true, feature);
  }
});
