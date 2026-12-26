import test from 'node:test';
import assert from 'node:assert/strict';
import { toCentimeters } from './rain.mjs';

for (const [mm, cm] of [[0, 0], [10, 1], [1, 0.1], [2.5, 0.25], [250, 25]]) {
	test(mm + ' mm should be ' + cm + ' cm', () => {
		assert.equal(toCentimeters(mm), cm);
	});
}
