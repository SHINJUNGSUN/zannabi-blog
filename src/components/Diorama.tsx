'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Mark from './Mark';
import { subscribeSky } from './skyState';
import styles from './Diorama.module.css';

// 잠실 모형은 #world 캔버스를 찾아 스스로 실행되는 스크립트라 전용 페이지에서 띄운다.
const SCENE_URL = '/jamsil/index.html';
const MIN_LOADING = 1200;
const STEPS = ['롯데월드타워를 세우는 중', '석촌호수에 물을 채우는 중', '매직아일랜드에 불을 켜는 중', '송파대로에 차를 내보내는 중'];

type SceneWindow = Window & { blogSetMinutes?: (minutes: number) => void };

// children: 모형 오른쪽(모바일은 아래)에 놓을 글 목록
export default function Diorama({ children }: { children?: ReactNode }) {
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
		<div className={styles.home}>
			<figure className={styles.view} aria-label="롯데월드타워와 석촌호수, 매직아일랜드가 있는 잠실 모형">
				<iframe ref={frameRef} className={`${styles.stage} ${ready ? styles.shown : ''}`} title="잠실 3D 디오라마" />
			</figure>

			<div className={styles.foot}>
				<span className={styles.location}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
						<circle cx="12" cy="10" r="2.4" />
					</svg>
					잠실, 석촌호수
				</span>
				<div className={styles.tools} role="group" aria-label="모형 확대와 축소">
					<button type="button" onClick={() => press('축소')} aria-label="축소" disabled={!ready}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12" />
						</svg>
					</button>
					<button type="button" onClick={() => press('확대')} aria-label="확대" disabled={!ready}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12M12 6v12" />
						</svg>
					</button>
					<button type="button" onClick={() => press('처음 구도')} aria-label="처음 구도로" disabled={!ready}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5" />
							<circle cx="12" cy="12" r="3.2" />
						</svg>
					</button>
				</div>
			</div>

			{children}

			<div className={`${styles.loader} ${ready ? styles.done : ''}`} role="status" aria-hidden={ready}>
				<div className={styles.orbit}>
					<Mark size={82} />
				</div>
				<p className={styles.brand}>Deep Thought</p>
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
		</div>
	);
}
