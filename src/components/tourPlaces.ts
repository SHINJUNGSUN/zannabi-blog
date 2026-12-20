// 둘러보기에서 고를 수 있는 장소. 앞의 8곳은 사진 칸으로 보여 주고, 나머지는 모형 스크립트의 시점 표에서 채운다.
export type Place = {
	id: string;
	tab: string;
	area: string;
	title: string;
	text: string;
	detail: string;
	x: number;
	y: number;
	zoom: number;
};

export type SceneApi = {
	views: Record<string, [string, ...unknown[]]>;
	set: (id: string, ...pose: number[]) => void;
	frame: (rect: { left: number; top: number; width: number; height: number }) => void;
	photo: (done: (blob: Blob | null) => void) => void;
	onflying: ((on: boolean) => void) | null;
};

export const FEATURED: Place[] = [
	{ id: 'rides', tab: '모노레일', area: '매직아일랜드', title: '레이크 스테이션', text: '역 아래 난간 옆에 빨강, 노랑, 파랑 풍선이 모여 있어요.', detail: '풍선', x: 0.518, y: 0.705, zoom: 2.45 },
	{ id: 'jetty', tab: '서호 데크', area: '서호 남쪽', title: '호숫가의 휴일', text: '바람개비를 든 아이와 흰 강아지가 같은 데크에 있어요.', detail: '바람개비', x: 0.355, y: 0.462, zoom: 2.6 },
	{ id: 'channel', tab: '잠실호수교', area: '동호와 서호', title: '잠실호수교', text: '차가 다니는 다리 아래로 양쪽 산책로와 물길이 이어져요.', detail: '물길', x: 0.491, y: 0.63, zoom: 2.25 },
	{ id: 'passage', tab: '갤러리', area: '잠실호수교 아래', title: '호수교갤러리', text: '다리 아래 벽을 따라 벚꽃 그림이 길게 펼쳐져요.', detail: '벽화', x: 0.683, y: 0.49, zoom: 2.2 },
	{ id: 'tunnel', tab: '벚꽃 터널', area: '동호 남쪽', title: '벚꽃 터널', text: '가로등이 하나씩 켜진 산책로 위로 꽃잎이 흩날려요.', detail: '산책로', x: 0.479, y: 0.613, zoom: 1.95 },
	{ id: 'easel', tab: '화가', area: '동호 동쪽', title: '호수를 그리는 사람', text: '빨간 모자를 쓴 화가의 캔버스에도 타워와 호수가 있어요.', detail: '그림', x: 0.504, y: 0.43, zoom: 2.75 },
	{ id: 'alley', tab: '꽃집 골목', area: '송리단길', title: '꽃집 옆 골목', text: '꽃집 건너편 옥상에 두 사람을 위한 식탁이 놓였어요.', detail: '옥상', x: 0.793, y: 0.571, zoom: 2.32 },
	{ id: 'tower', tab: '타워', area: '잠실', title: '롯데월드타워', text: '타워 꼭대기의 두 갈래 첨탑을 가까이에서 볼 수 있어요.', detail: '첨탑', x: 0.473, y: 0.125, zoom: 2.6 },
];

export function allPlaces(views: SceneApi['views'] | undefined): Place[] {
	if (!views) return FEATURED;
	const rest = Object.entries(views)
		.filter(([id]) => !FEATURED.some((p) => p.id === id))
		.map(([id, [name]]) => {
			const [area, title] = name.split(' · ');
			return { id, tab: title || area, area: title ? area : '잠실', title: title || area, text: '드래그로 돌리고, 휠이나 두 손가락으로 확대해 보세요.', detail: '중앙', x: 0.5, y: 0.5, zoom: 1.8 };
		});
	return [...FEATURED, ...rest];
}

export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

// 같은 장소 안에서 확대·회전을 바꿀 때 짧게 이어 준다. 장소를 바꿀 때는 모형 스크립트가 비행 경로를 만든다.
export function tween(from: number[], to: number[], apply: (pose: number[]) => void, ms = 420) {
	let frame = 0;
	const begin = performance.now();
	const tick = (now: number) => {
		const t = clamp((now - begin) / ms, 0, 1);
		const p = t * t * (3 - 2 * t);
		apply(to.map((v, i) => from[i] + (v - from[i]) * p));
		if (t < 1) frame = requestAnimationFrame(tick);
	};
	frame = requestAnimationFrame(tick);
	return () => cancelAnimationFrame(frame);
}
