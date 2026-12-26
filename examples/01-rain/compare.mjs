const cases = [[0, 0], [10, 1], [25, 2.5], [2.5, 0.25]];
const candidates = {
	'除以 100': x => x / 100,
	'写死 2.5': x => 2.5,
	'只特判 25': x => x === 25 ? 2.5 : x / 100,
	'除以 10': x => x / 10,
};
for (const [label, convert] of Object.entries(candidates)) {
	const results = cases.map(([mm, cm]) => convert(mm) === cm ? '✓' : '×');
	console.log(label, results.join(' '));
}
