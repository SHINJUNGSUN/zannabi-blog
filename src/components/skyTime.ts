// 인라인 스크립트로도 쓰이므로(toString) 바깥 변수나 import를 참조하면 안 된다.
// minutes: 서울 시각(0시부터 지난 분). 없으면 지금 서울 시각을 쓴다.
export function applySky(minutes?: number) {
	// [서울 시각, 밝기, 채도, 덮는 색 r, g, b, 덮는 색 불투명도]
	const keys = [
		[0, 0.55, 0.75, 11, 16, 38, 0.55],
		[4.5, 0.55, 0.75, 11, 16, 38, 0.55],
		[6, 0.8, 0.9, 60, 64, 122, 0.25],
		[8, 1.08, 0.95, 150, 190, 255, 0.12],
		[15, 1.1, 0.95, 150, 190, 255, 0.12],
		[17.5, 1, 1, 150, 190, 255, 0],
		[19, 0.85, 1, 40, 40, 100, 0.2],
		[20.5, 0.55, 0.75, 11, 16, 38, 0.55],
		[24, 0.55, 0.75, 11, 16, 38, 0.55],
	];
	if (minutes === undefined) {
		const parts = new Intl.DateTimeFormat('en-GB', {
			timeZone: 'Asia/Seoul',
			hour: 'numeric',
			minute: 'numeric',
			hourCycle: 'h23',
		}).formatToParts(new Date());
		const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
		minutes = part('hour') * 60 + part('minute');
	}
	const hour = (((minutes % 1440) + 1440) % 1440) / 60;

	let i = 0;
	while (hour >= keys[i + 1][0]) i++;
	const [h0, ...a] = keys[i];
	const [h1, ...b] = keys[i + 1];
	const t = (hour - h0) / (h1 - h0);
	const v = a.map((x, k) => x + (b[k] - x) * t);

	const s = document.documentElement.style;
	s.setProperty('--sky-brightness', v[0].toFixed(3));
	s.setProperty('--sky-saturate', v[1].toFixed(3));
	s.setProperty('--sky-overlay', `rgba(${Math.round(v[2])}, ${Math.round(v[3])}, ${Math.round(v[4])}, ${v[5].toFixed(3)})`);
}
