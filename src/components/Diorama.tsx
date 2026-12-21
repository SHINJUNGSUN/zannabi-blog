'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Mark from './Mark';
import Visitors from './blog/Visitors';
import Tour from './Tour';
import { clamp, tween, type SceneApi } from './tourPlaces';
import { subscribeSky } from './skyState';
import styles from './Diorama.module.css';

// 잠실 모형은 #world 캔버스를 찾아 스스로 실행되는 스크립트라 전용 페이지에서 띄운다.
const SCENE_URL = '/jamsil/index.html';
const MIN_LOADING = 1200;
const STEPS = ['롯데월드타워를 세우는 중', '석촌호수에 물을 채우는 중', '매직아일랜드에 불을 켜는 중', '송파대로에 차를 내보내는 중'];

type SceneWindow = Window & { blogSetMinutes?: (minutes: number) => void; blogTour?: SceneApi };
const HOME = [1, 0, 0];

// children: 모형 오른쪽(모바일은 아래)에 놓을 글 목록
export default function Diorama({ children }: { children?: ReactNode }) {
	const frameRef = useRef<HTMLIFrameElement>(null);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [step, setStep] = useState(0);
	const [tour, setTour] = useState(false);
	const [flying, setFlying] = useState(false);
	const [returning, setReturning] = useState(false);
	const viewRef = useRef<HTMLDivElement>(null);
	const openRef = useRef<HTMLButtonElement>(null);
	const focusBack = useRef(false);
	// 홈 구도: [배율, 좌우 회전, 위아래 기울기]
	const pose = useRef([...HOME]);
	const stopTween = useRef(() => {});
	const api = useCallback(() => (frameRef.current?.contentWindow as SceneWindow | null)?.blogTour, []);

	// 다른 메뉴로 가면 페이지를 비워 3D가 뒤에서 계속 돌지 않게 한다.
	useEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		let observer: MutationObserver | null = null;
		let unsubscribe = () => {};
		let reveal = 0;
		const start = performance.now();

		// 모형 스크립트는 WebGL 복구나 계절이 바뀔 때 스스로 새로고침하므로 로드마다 다시 연결한다.
		const onLoad = () => {
			observer?.disconnect();
			unsubscribe();
			const doc = frame.contentDocument;
			const waiting = doc?.getElementById('waiting');
			if (!doc || !waiting) return;
			let wired = false;
			// 모형이 준비되면 #waiting을 숨기고, 실패하면 #progress에 안내 문구를 쓴다.
			const check = () => {
				if (waiting.hidden && !wired) {
					wired = true;
					const scene = api();
					if (scene) scene.onflying = setFlying;
					window.dispatchEvent(new Event('resize'));
					// 캐시로 금방 준비돼도 로딩 화면이 번쩍 지나가지 않게 잠깐 보여 준다.
					if (!reveal) reveal = window.setTimeout(() => setReady(true), Math.max(0, MIN_LOADING - (performance.now() - start)));
				}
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
			stopTween.current();
			observer?.disconnect();
			clearTimeout(reveal);
			unsubscribe();
			frame.src = 'about:blank';
			setReady(false);
			setError(null);
		};
	}, [api]);

	// 모형을 왼쪽(모바일은 위) 칸 가운데에 맞춘다. 캔버스는 화면 전체를 덮고 카메라 중심만 옮긴다.
	useEffect(() => {
		const view = viewRef.current,
			frame = frameRef.current;
		if (!view || !frame) return;
		const fit = () => {
			const a = view.getBoundingClientRect(),
				b = frame.getBoundingClientRect();
			api()?.frame({ left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height });
		};
		const observer = new ResizeObserver(fit);
		observer.observe(view);
		observer.observe(frame);
		window.addEventListener('resize', fit);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', fit);
		};
	}, [api]);

	// 홈 모형 칸: 끌어서 돌리고, 휠·두 손가락으로 확대한다.
	useEffect(() => {
		const view = viewRef.current;
		if (!view) return;
		const pointers = new Map<number, { x: number; y: number }>();
		let start: { mx: number; my: number; dist: number; pose: number[] } | null = null;
		const apply = () => {
			const [z, yaw, pitch] = pose.current;
			api()?.set('home', z, 0, 0, yaw, pitch);
		};
		const measure = () => {
			const [a, b] = [...pointers.values()];
			return b ? { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, dist: Math.max(3, Math.hypot(a.x - b.x, a.y - b.y)) } : { mx: a.x, my: a.y, dist: 0 };
		};
		const begin = () => (start = { ...measure(), pose: [...pose.current] });
		const down = (e: PointerEvent) => {
			if (e.button !== 0 || pointers.size >= 2) return;
			stopTween.current();
			view.setPointerCapture(e.pointerId);
			view.toggleAttribute('data-held', true);
			pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
			begin();
		};
		const drift = (e: PointerEvent) => {
			if (!pointers.has(e.pointerId) || !start) return;
			pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
			const p = measure(),
				[z, yaw, pitch] = start.pose;
			const next = [z, yaw - ((p.mx - start.mx) / view.clientWidth) * 2.2, clamp(pitch + ((p.my - start.my) / view.clientHeight) * 1.3, -0.45, 0.9)];
			if (p.dist && start.dist) next[0] = clamp((z * p.dist) / start.dist, 0.78, 3);
			pose.current = next;
			apply();
		};
		const up = (e: PointerEvent) => {
			if (!pointers.delete(e.pointerId)) return;
			if (pointers.size) begin();
			else view.toggleAttribute('data-held', false);
		};
		const wheel = (e: WheelEvent) => {
			if (e.ctrlKey) return;
			e.preventDefault();
			stopTween.current();
			pose.current[0] = clamp(pose.current[0] * Math.exp(-clamp(e.deltaY, -150, 150) * 0.0024), 0.78, 3);
			apply();
		};
		view.addEventListener('pointerdown', down);
		view.addEventListener('pointermove', drift);
		for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) view.addEventListener(type, up);
		view.addEventListener('wheel', wheel, { passive: false });
		return () => {
			view.removeEventListener('pointerdown', down);
			view.removeEventListener('pointermove', drift);
			for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) view.removeEventListener(type, up);
			view.removeEventListener('wheel', wheel);
		};
	}, [api]);

	// 둘러보기에서 돌아오는 비행이 끝나면 홈 화면을 다시 보여 준다.
	useEffect(() => {
		if (!returning && focusBack.current) {
			focusBack.current = false;
			openRef.current?.focus({ preventScroll: true });
		}
		if (!returning) return;
		if (!flying) {
			const timer = setTimeout(() => setReturning(false), 300);
			return () => clearTimeout(timer);
		}
	}, [returning, flying]);

	useEffect(() => {
		const root = document.documentElement;
		if (tour) root.dataset.tour = '';
		else delete root.dataset.tour;
		return () => {
			delete root.dataset.tour;
		};
	}, [tour]);

	// 로딩 화면이 덮고 있는 동안에는 뒤 페이지가 스크롤되지 않게 막는다.
	useEffect(() => {
		if (ready) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		return () => {
			root.style.overflow = before;
		};
	}, [ready]);

	useEffect(() => {
		if (ready || error) return;
		const timer = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 1600);
		return () => clearInterval(timer);
	}, [ready, error]);

	const setHome = (next: number[]) => {
		stopTween.current();
		const to = [clamp(next[0], 0.78, 3), next[1], next[2]];
		stopTween.current = tween(pose.current, to, (p) => {
			pose.current = p;
			api()?.set('home', p[0], 0, 0, p[1], p[2]);
		});
	};
	const zoomBy = (n: number) => setHome([Math.round((pose.current[0] + n * 0.25) * 100) / 100, pose.current[1], pose.current[2]]);

	const openTour = () => {
		stopTween.current();
		window.scrollTo(0, 0);
		setReturning(false);
		setTour(true);
	};
	const closeTour = useCallback(() => {
		const [z, yaw, pitch] = pose.current;
		api()?.set('home', z, 0, 0, yaw, pitch);
		setTour(false);
		setReturning(true);
		focusBack.current = true;
	}, [api]);

	return (
		<div className={`${styles.home} ${tour || returning ? styles.away : ''}`}>
			<iframe ref={frameRef} className={`${styles.stage} ${ready ? styles.shown : ''}`} title="잠실 3D 디오라마" tabIndex={-1} aria-hidden="true" />
			<div ref={viewRef} className={styles.view} role="img" aria-label="롯데월드타워와 석촌호수, 매직아일랜드가 있는 잠실 모형. 끌어서 돌리고 휠로 확대할 수 있어요." />

			<div className={styles.foot}>
				<span className={styles.location}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
						<circle cx="12" cy="10" r="2.4" />
					</svg>
					잠실, 석촌호수
				</span>
				<Visitors className={styles.visitors} />
				<button ref={openRef} type="button" className={styles.open} onClick={openTour} disabled={!ready}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<circle cx="12" cy="12" r="8.5" />
						<path d="m15.5 8.5-2 5-5 2 2-5z" />
					</svg>
					<span>둘러보기</span>
				</button>
				<div className={styles.tools} role="group" aria-label="모형 확대와 축소">
					<button type="button" onClick={() => zoomBy(-1)} aria-label="축소" disabled={!ready}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12" />
						</svg>
					</button>
					<button type="button" onClick={() => zoomBy(1)} aria-label="확대" disabled={!ready}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M6 12h12M12 6v12" />
						</svg>
					</button>
					<button type="button" onClick={() => setHome(HOME)} aria-label="처음 구도로" disabled={!ready}>
						<svg viewBox="0 0 24 24" aria-hidden="true">
							<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5" />
							<circle cx="12" cy="12" r="3.2" />
						</svg>
					</button>
				</div>
			</div>

			{children}

			<Visitors className={styles.visitorsEnd} />

			<Tour api={api} open={tour} flying={flying} onClose={closeTour} />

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
