import test from 'node:test';
import assert from 'node:assert/strict';
import { toCentimeters } from './rain.mjs';

test('25 mm should be 2.5 cm', () => {
	assert.equal(toCentimeters(25), 2.5);
});
