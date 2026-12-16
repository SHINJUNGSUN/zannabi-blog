'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './Diorama.module.css';

type Scene = { dispose(): void };
type SceneModule = { mount(canvas: HTMLCanvasElement): Scene | null };

const SCENE_URL = '/diorama/scene.mjs';

export default function Diorama() {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		let scene: Scene | null = null;
		let cancelled = false;
		import(/* webpackIgnore: true */ /* turbopackIgnore: true */ SCENE_URL)
			.then(({ mount }: SceneModule) => {
				if (cancelled || !canvasRef.current) return;
				scene = mount(canvasRef.current);
				if (!scene) setFailed(true);
			})
			.catch(() => {
				if (!cancelled) setFailed(true);
			});
		return () => {
			cancelled = true;
			scene?.dispose();
		};
	}, []);

	return failed ? (
		// eslint-disable-next-line @next/next/no-img-element
		<img className={styles.still} src="/diorama/view.webp" alt="서울 디오라마 전경" />
	) : (
		<canvas ref={canvasRef} className={styles.stage} aria-label="서울 3D 디오라마" />
	);
}
