// Deep Thought 마크: D 모양 작은 섬. 위쪽 금빛 면이 섬의 땅, 아래 보라 면이 섬의 옆면이다.
export const TOP =
	'M1.5 7.8L11.7 3.15C17.83 0.44 25.62 1.34 29.1 5.15C32.58 8.96 30.43 14.24 24.3 16.95L14.1 21.6Z M10.18 8.92L14.98 6.74C17.92 5.44 21.66 5.87 23.33 7.7C25 9.53 23.97 12.06 21.02 13.36L16.23 15.55Z';
export const SIDE =
	'M1.5 11L14.1 24.8 24.3 20.15C28.29 18.39 30.76 15.42 30.76 12.39v5.8C30.76 21.22 28.29 24.19 24.3 25.95L14.1 30.6 1.5 16.8Z';

export default function Mark({ size = 20, className }: { size?: number; className?: string }) {
	return (
		<svg className={className} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
			<path d={TOP} fill="#ffda9e" fillRule="evenodd" />
			<path d={SIDE} fill="#c6a3e8" />
		</svg>
	);
}
