// 둘러보기에서 고를 수 있는 장소. 앞의 8곳은 사진 칸으로 보여 주고, 나머지는 모형 스크립트의 시점 표에서 채운다.
export type Place = {
	id: string;
	tab: string;
	area: string;
	title: string;
	text: string;
};

export type SceneApi = {
	views: Record<string, [string, ...unknown[]]>;
	set: (id: string, ...pose: number[]) => void;
	frame: (rect: { left: number; top: number; width: number; height: number }) => void;
	onflying: ((on: boolean) => void) | null;
};

export const FEATURED: Place[] = [
	{ id: 'rides', tab: '모노레일', area: '매직아일랜드', title: '레이크 스테이션', text: '파란 지붕의 성 앞에 모노레일이 멈춰 서고, 롤러코스터 레일이 그 둘레를 감아 돌아요.' },
	{ id: 'jetty', tab: '서호 데크', area: '서호 남쪽', title: '호숫가의 휴일', text: '산책로 끝 나무 데크가 물 위로 나와 있고, 가로등 아래로 사람들이 천천히 걸어요.' },
	{ id: 'channel', tab: '잠실호수교', area: '동호와 서호', title: '잠실호수교', text: '두 호수를 잇는 물길 위로 차가 다니는 다리가 지나고, 그 너머로 매직아일랜드의 성이 보여요.' },
	{ id: 'passage', tab: '갤러리', area: '잠실호수교 아래', title: '호수교갤러리', text: '다리 아래 산책로를 따라 벚꽃 그림이 길게 이어지고, 천장 조명이 물 위에 비쳐요.' },
	{ id: 'tunnel', tab: '벚꽃 터널', area: '동호 남쪽', title: '벚꽃 터널', text: '가로등이 줄지어 켜진 산책로 위로 나뭇가지가 터널처럼 이어져요.' },
	{ id: 'easel', tab: '동호 데크', area: '동호 동쪽', title: '동호 전망 데크', text: '데크에 서면 둥글게 휘어진 호숫가와 불 켜진 건물들이 한눈에 들어와요.' },
	{ id: 'alley', tab: '꽃집 골목', area: '송리단길', title: '꽃집 옆 골목', text: '꽃집 건너편 옥상에 줄조명과 식탁이 놓였고, 골목으로 사람들이 오가요.' },
	{ id: 'tower', tab: '타워', area: '잠실', title: '롯데월드타워', text: '두 갈래로 갈라진 첨탑부터 아래 돔 지붕까지, 타워 전체를 올려다볼 수 있어요.' },
];

export function allPlaces(views: SceneApi['views'] | undefined): Place[] {
	if (!views) return FEATURED;
	const rest = Object.entries(views)
		.filter(([id]) => !FEATURED.some((p) => p.id === id))
		.map(([id, [name]]) => {
			const [area, title] = name.split(' · ');
			return { id, tab: title || area, area: title ? area : '잠실', title: title || area, text: '드래그로 돌리고, 휠이나 두 손가락으로 확대해 보세요.' };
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
