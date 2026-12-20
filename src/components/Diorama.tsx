'use client';

import { useEffect, useRef, useState } from 'react';
import Mark from './Mark';
import { subscribeSky } from './skyState';
import styles from './Diorama.module.css';

// 잠실 모형은 #world 캔버스를 찾아 스스로 실행되는 스크립트라 전용 페이지에서 띄운다.
const SCENE_URL = '/jamsil/index.html';
const MIN_LOADING = 1200;
const STEPS = ['롯데월드타워를 세우는 중', '석촌호수에 물을 채우는 중', '매직아일랜드에 불을 켜는 중', '송파대로에 차를 내보내는 중'];

type SceneWindow = Window & { blogSetMinutes?: (minutes: number) => void };

export default function Diorama() {
	const frameRef = useRef<HTMLIFrameElement>(null);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [step, setStep] = useState(0);

	// 다른 메뉴로 가면 페이지를 비워 3D가 뒤에서 계속 돌지 않게 한다.
	useEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		let observer: MutationObserver | null = null;
		let unsubscribe = () => {};
		let reveal = 0;
		const start = performance.now();

		const onLoad = () => {
			const doc = frame.contentDocument;
			const waiting = doc?.getElementById('waiting');
			if (!doc || !waiting) return;
			// 모형이 준비되면 #waiting을 숨기고, 실패하면 #progress에 안내 문구를 쓴다.
			const check = () => {
				// 캐시로 금방 준비돼도 로딩 화면이 번쩍 지나가지 않게 잠깐 보여 준다.
				if (waiting.hidden && !reveal) reveal = window.setTimeout(() => setReady(true), Math.max(0, MIN_LOADING - (performance.now() - start)));
				const text = doc.getElementById('progress')?.textContent ?? '';
				if (text.includes('없어요')) setError(text);
			};
			observer = new MutationObserver(check);
			observer.observe(waiting, { attributes: true, childList: true, subtree: true, characterData: true });
			check();
			unsubscribe = subscribeSky(({ minutes }) => (frame.contentWindow as SceneWindow | null)?.blogSetMinutes?.(minutes));
		};

		frame.addEventListener('load', onLoad);
		frame.src = SCENE_URL;
		return () => {
			frame.removeEventListener('load', onLoad);
			observer?.disconnect();
			clearTimeout(reveal);
			unsubscribe();
			frame.src = 'about:blank';
			setReady(false);
			setError(null);
		};
	}, []);

	useEffect(() => {
		if (ready || error) return;
		const timer = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 1600);
		return () => clearInterval(timer);
	}, [ready, error]);

	// 모형 페이지에 숨겨 둔 원래 조작 버튼을 대신 눌러 준다.
	const press = (label: string) => {
		const doc = frameRef.current?.contentDocument;
		doc?.querySelector<HTMLButtonElement>(`.j-view button[aria-label="${label}"]`)?.click();
	};

	return (
		<>
			<iframe ref={frameRef} className={`${styles.stage} ${ready ? styles.shown : ''}`} title="잠실 3D 디오라마" />

			<div className={`${styles.loader} ${ready ? styles.done : ''}`} role="status" aria-hidden={ready}>
				<div className={styles.orbit}>
					<Mark size={56} />
				</div>
				<p className={styles.brand}>DEEP THOUGHT</p>
				<p className={styles.place}>JAMSIL · 37.51°N 127.10°E</p>
				{error ? (
					<p className={styles.error}>{error}</p>
				) : (
					<>
						<span className={styles.bar} aria-hidden="true" />
						<p key={step} className={styles.step}>
							{STEPS[step]}
						</p>
					</>
				)}
			</div>

			{ready && (
				<div className={styles.tools} role="group" aria-label="디오라마 보기 조절">
					<button type="button" onClick={() => press('축소')} aria-label="축소">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12" />
						</svg>
					</button>
					<button type="button" onClick={() => press('확대')} aria-label="확대">
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12M12 6v12" />
						</svg>
					</button>
					<button type="button" onClick={() => press('처음 구도')} aria-label="처음 구도로">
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
