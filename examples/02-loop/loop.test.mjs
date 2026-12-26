import test from 'node:test';
import assert from 'node:assert/strict';
import { run, scripted } from './loop.mjs';

test('the result and the call share the same ID', () => {
	const { thread, stop } = run(scripted);
	assert.deepEqual(thread.map(t => t.kind), ['user', 'call', 'result', 'answer']);
	assert.equal(thread[2].value.cm, 2.5);
	assert.equal(thread[1].id, thread[2].id);
	assert.equal(stop, 'answer');
});
test('checks the name before the arguments', () => {
	const { thread } = run(() => ({ kind: 'call', name: 'not_registered', id: 'a' }), 1);
	assert.equal(thread[2].error, 'unknown_tool');
});
test('bad inputs cannot manufacture a result', () => {
	for (const mm of ['25', undefined, NaN, Infinity, -1]) {
		const out = run(() => ({kind: 'call', name: 'convert', args: { mm }, id: 'x'}), 1);
		assert.equal(out.thread[2].error, 'invalid_mm');
	}
});
test('duplicate, budget and malformed response are different conditions', () => {
	const call = { kind: 'call', name: 'convert', args: { mm: 25 }, id: 'c' };
	assert.equal(run(() => call).stop, 'duplicate_id');
	assert.equal(run((_, i) => ({ ...call, id: String(i) })).stop, 'turn_limit');
	assert.equal(run(() => null).stop, 'protocol_error');
});
