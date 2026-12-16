// 우측 알약(StatusPill)이 정한 시각과 날씨를 디오라마로 전한다.
export type SkyState = { minutes: number; weatherCode: number | null };

let current: SkyState | null = null;
const listeners = new Set<(state: SkyState) => void>();

export function publishSky(state: SkyState) {
	current = state;
	listeners.forEach((listener) => listener(state));
}

export function subscribeSky(listener: (state: SkyState) => void) {
	if (current) listener(current);
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
