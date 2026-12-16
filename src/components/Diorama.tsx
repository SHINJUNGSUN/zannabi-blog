'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Diorama.module.css';

type Scene = { zoomIn(): void; zoomOut(): void; reset(): void; dispose(): void };
type SceneModule = { mount(canvas: HTMLCanvasElement): Scene | null };

const SCENE_URL = '/diorama/scene.mjs';

export default function Diorama() {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [scene, setScene] = useState<Scene | null>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		let mounted: Scene | null = null;
		let cancelled = false;
		import(/* webpackIgnore: true */ /* turbopackIgnore: true */ SCENE_URL)
			.then(({ mount }: SceneModule) => {
				if (cancelled || !canvasRef.current) return;
				mounted = mount(canvasRef.current);
				if (mounted) setScene(mounted);
				else setFailed(true);
			})
			.catch(() => {
				if (!cancelled) setFailed(true);
			});
		return () => {
			cancelled = true;
			mounted?.dispose();
			setScene(null);
		};
	}, []);

	if (failed) {
		// eslint-disable-next-line @next/next/no-img-element
		return <img className={styles.still} src="/diorama/view.webp" alt="서울 디오라마 전경" />;
	}

	return (
		<>
			<canvas ref={canvasRef} className={styles.stage} aria-label="서울 3D 디오라마" />
			{scene && (
				<div className={styles.tools} role="group" aria-label="디오라마 보기 조절">
					<button type="button" onClick={() => scene.zoomOut()} aria-label="축소">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12" />
						</svg>
					</button>
					<button type="button" onClick={() => scene.zoomIn()} aria-label="확대">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12M12 6v12" />
						</svg>
					</button>
					<button type="button" onClick={() => scene.reset()} aria-label="처음 구도로">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" />
							<circle cx="12" cy="12" r="3" />
						</svg>
					</button>
				</div>
			)}
		</>
	);
}
