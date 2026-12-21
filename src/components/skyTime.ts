// 인라인 스크립트로도 쓰이므로(toString) 바깥 변수나 import를 참조하면 안 된다.
// minutes: 서울 시각(0시부터 지난 분). 없으면 지금 서울 시각을 쓴다.
export function applySky(minutes?: number) {
	// [서울 시각, 그 시각의 하늘]. 이웃한 두 시각 사이에서는 앞 하늘 위에 뒤 하늘을 서서히 겹친다.
	const stops: [number, string][] = [
		[0, 'night'],
		[4.5, 'night'],
		[6, 'dawn'],
		[7, 'dawn'],
		[8.5, 'day'],
		[16, 'day'],
		[17.5, 'sunset'],
		[18.5, 'sunset'],
		[20, 'night'],
		[24, 'night'],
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
	while (hour >= stops[i + 1][0]) i++;
	const [h0, from] = stops[i];
	const [h1, to] = stops[i + 1];
	const t = (hour - h0) / (h1 - h0);

	document.documentElement.dataset.sky = t < 0.5 ? from : to;
	const s = document.documentElement.style;
	for (const sky of ['dawn', 'day', 'sunset', 'night']) {
		const opacity = sky === to && sky !== from ? t : sky === from ? 1 : 0;
		s.setProperty(`--sky-${sky}`, opacity.toFixed(3));
		s.setProperty(`--sky-${sky}-z`, sky === to ? '2' : sky === from ? '1' : '0');
	}
}
