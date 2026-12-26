// 教学替身。没有接入真实模型。只允许预先登记的一项纯函数。
import { toCentimeters } from '../01-rain/after/rain.mjs';

const tools = new Map([
	['convert', ({ mm }) => {
		if (!Number.isFinite(mm) || mm < 0) throw new Error('invalid_mm');
		return { cm: toCentimeters(mm) };
	}],
]);

export function scripted(thread) {
	const last = thread.at(-1);
	if (last.kind === 'user') {
		return { kind: 'call', id: 'c1', name: 'convert', args: { mm: 25 } };
	}
	if (last.kind === 'result' && last.ok) {
		return { kind: 'answer', text: '换算结果是 ' + last.value.cm + ' 厘米。' };
	}
	return { kind: 'answer', text: '换算未完成，请检查输入和可用工具。' };
}

export function run(decide, maxTurns = 4) {
	const thread = [{ kind: 'user', text: '25 毫米是多少厘米？' }];
	const seen = new Set();
	for (let turn = 1; turn <= maxTurns; turn++) {
		const item = decide(structuredClone(thread), turn);
		if (item?.kind === 'answer' && typeof item.text === 'string') {
			return { stop: 'answer', thread: [...thread, item] };
		}
		if (item?.kind !== 'call' || typeof item.id !== 'string' || !item.id) {
			return { stop: 'protocol_error', thread };
		}
		if (seen.has(item.id)) return { stop: 'duplicate_id', thread };
		seen.add(item.id);
		thread.push(structuredClone(item));
		try {
			const fn = tools.get(item.name);
			if (!fn) throw new Error('unknown_tool');
			const value = fn(item.args ?? {});
			thread.push({ kind: 'result', id: item.id, ok: true, value });
		} catch (error) {
			thread.push({ kind: 'result', id: item.id, ok: false, error: error.message });
		}
	}
	return { stop: 'turn_limit', thread };
}
