import { run, scripted } from './loop.mjs';

const modes = {
	ok: scripted,
	invalid: (thread) => thread.length === 1
		? { kind: 'call', id: 'c1', name: 'convert', args: { mm: -2 } }
		: scripted(thread),
	repeat: () => ({ kind: 'call', id: 'same', name: 'convert', args: { mm: 25 } }),
	endless: (_, i) => ({ kind: 'call', id: 't' + i, name: 'convert', args: { mm: 25 } }),
};
const name = process.argv[2] ?? 'ok';
if (!Object.hasOwn(modes, name)) throw new Error('Use ok, invalid, repeat or endless');
const output = run(modes[name]);
for (const item of output.thread) console.log(JSON.stringify(item));
console.log('stop =', output.stop);
