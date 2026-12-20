'use client';

import { useEffect, useRef, useState } from 'react';
import Mark from './Mark';
import { POSTS, type JamsilPost } from './jamsilPosts';
import { subscribeSky } from './skyState';
import styles from './Diorama.module.css';

// 잠실 모형은 #world 캔버스를 찾아 스스로 실행되는 스크립트라 전용 페이지에서 띄운다.
const SCENE_URL = '/jamsil/index.html';
const MIN_LOADING = 1200;
const STEPS = ['롯데월드타워를 세우는 중', '석촌호수에 물을 채우는 중', '매직아일랜드에 불을 켜는 중', '송파대로에 차를 내보내는 중'];

type BlogCamera = {
	visit(view: JamsilPost['view'], left?: number, lift?: number): void;
	back(): void;
	home(zoom?: number): void;
	project(points: JamsilPost['pin'][]): [number, number, boolean][];
};
type SceneWindow = Window & { blogSetMinutes?: (minutes: number) => void; blogCamera?: BlogCamera };

const wide = () => window.innerWidth > 760;
// 넓은 화면은 양옆 라벨이 들어갈 자리를 남기고, 글을 열면 장소를 왼쪽(좁은 화면은 위쪽)으로 비켜 놓는다.
const HOME_ZOOM = () => (wide() ? 0.82 : 1);
const offsets = (): [number, number] => (wide() ? [0.2, 0] : [0, 0.22]);

export default function Diorama() {
	const frameRef = useRef<HTMLIFrameElement>(null);
	const [ready, setReady] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [step, setStep] = useState(0);
	const [open, setOpen] = useState<number | null>(null);
	const pinRefs = useRef<(HTMLButtonElement | null)[]>([]);
	const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
	const lineRefs = useRef<(SVGPathElement | null)[]>([]);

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
			setOpen(null);
		};
	}, []);

	const camera = () => (frameRef.current?.contentWindow as SceneWindow | null)?.blogCamera;

	// 준비되면 라벨 자리를 남기도록 살짝 물러나고, 매 프레임 핀과 연결선을 모형 위치에 맞춘다.
	useEffect(() => {
		if (!ready) return;
		camera()?.home(HOME_ZOOM());
		let raf = 0;
		const draw = () => {
			raf = requestAnimationFrame(draw);
			const spots = camera()?.project(POSTS.map((p) => p.pin));
			if (!spots) return;
			spots.forEach(([x, y, visible], i) => {
				const pin = pinRefs.current[i];
				if (pin) {
					pin.style.transform = `translate(${x}px, ${y}px)`;
					pin.style.opacity = visible ? '' : '0';
				}
				const label = labelRefs.current[i];
				const line = lineRefs.current[i];
				if (!label || !line) return;
				const r = label.getBoundingClientRect();
				const left = r.left > x;
				const end = left ? r.left - 14 : r.right + 14;
				const level = r.top + r.height * 0.42;
				line.setAttribute('d', `M${x} ${y} L${end + (x - end) * 0.32} ${level} H${end}`);
				line.style.opacity = visible && r.width ? '' : '0';
			});
		};
		draw();
		return () => cancelAnimationFrame(raf);
	}, [ready]);

	const read = (i: number) => {
		setOpen(i);
		camera()?.visit(POSTS[i].view, ...offsets());
	};
	const close = () => {
		setOpen(null);
		camera()?.back();
	};
	const home = () => {
		setOpen(null);
		camera()?.home(HOME_ZOOM());
	};

	useEffect(() => {
		if (open === null) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') close();
		};
		document.addEventListener('keydown', onKey);
		return () => document.removeEventListener('keydown', onKey);
	});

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

			{ready && (
				<div className={`${styles.map} ${open !== null ? styles.reading : ''}`}>
					<svg className={styles.lines} aria-hidden="true">
						{POSTS.map((p, i) => (
							<path key={p.slug} ref={(el) => void (lineRefs.current[i] = el)} />
						))}
					</svg>
					{POSTS.map((p, i) => (
						<button
							key={p.slug}
							type="button"
							ref={(el) => void (pinRefs.current[i] = el)}
							className={`${styles.pin} ${open === i ? styles.current : ''}`}
							onClick={() => read(i)}
							aria-label={`${p.where} · ${p.title.join(' ')}`}
						>
							<i />
						</button>
					))}
					{POSTS.map((p, i) => (
						<button
							key={p.slug}
							type="button"
							ref={(el) => void (labelRefs.current[i] = el)}
							className={`${styles.label} ${styles[`l${i}`]}`}
							onClick={() => read(i)}
						>
							<strong>
								{p.title[0]}
								<br /> {p.title[1]}
							</strong>
							<span>{p.where} →</span>
						</button>
					))}
				</div>
			)}

			{open !== null && <Reader key={open} post={POSTS[open]} next={POSTS[(open + 1) % POSTS.length]} onNext={() => read((open + 1) % POSTS.length)} onClose={close} />}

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
					<button type="button" onClick={home} aria-label="처음 구도로">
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

function Reader({ post, next, onNext, onClose }: { post: JamsilPost; next: JamsilPost; onNext(): void; onClose(): void }) {
	return (
		<aside className={styles.reader} aria-labelledby="reading-title">
			<header className={styles.readerHead}>
				<span>
					{post.where} · {post.topic}
				</span>
				<button type="button" onClick={onClose} aria-label="글 닫고 모형으로 돌아가기">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 6l12 12M18 6 6 18" />
					</svg>
				</button>
			</header>
			<h1 id="reading-title" className={styles.readerTitle}>
				{post.title[0]}
				<br />
				{post.title[1]}
			</h1>
			<p className={styles.by}>신중선 · {post.where}</p>
			{/* eslint-disable-next-line @next/next/no-img-element */}
			<img className={styles.cover} src={post.image} alt={post.alt} />
			<article className={styles.article}>
				<p className={styles.intro}>{post.intro}</p>
				<h2>{post.heading}</h2>
				{post.paragraphs.map((text) => (
					<p key={text.slice(0, 12)}>{text}</p>
				))}
				<p className={styles.detail}>{post.detail}</p>
			</article>
			<button type="button" className={styles.next} onClick={onNext}>
				<span>다음 글 · {next.where}</span>
				<strong>{next.title.join(' ')}</strong>
			</button>
		</aside>
	);
}
