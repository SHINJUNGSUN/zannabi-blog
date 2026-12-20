'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent as KeyEvent } from 'react';
import Mark from './Mark';
import { FEATURED, allPlaces, clamp, tween, type Place, type SceneApi } from './tourPlaces';
import styles from './Tour.module.css';

type Props = {
	api: () => SceneApi | undefined;
	open: boolean;
	flying: boolean;
	onClose: () => void;
};
type Controls = {
	show: (on: boolean) => void;
	select: (i: number) => void;
	step: (n: number) => void;
	adjust: (n: number) => void;
	home: () => void;
	find: () => void;
	save: () => void;
};

const pad = (n: number) => String(n).padStart(2, '0');
const label = (p: Place) => (p.area === p.title ? p.title : `${p.area} · ${p.title}`);

// 63곳을 고르는 목록. 브라우저 기본 select는 펼친 목록을 꾸밀 수 없어 직접 만든다.
function PlacePicker({ places, index, onPick }: { places: Place[]; index: number; onPick: (i: number) => void }) {
	const [open, setOpen] = useState(false);
	const [hover, setHover] = useState(index);
	const rootRef = useRef<HTMLDivElement>(null);
	const listRef = useRef<HTMLUListElement>(null);
	const id = useId();

	useEffect(() => {
		if (!open) return;
		listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'center' });
		const away = (e: PointerEvent) => {
			if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('pointerdown', away);
		return () => document.removeEventListener('pointerdown', away);
	}, [open]);

	useEffect(() => {
		listRef.current?.querySelector<HTMLElement>(`[data-i="${hover}"]`)?.scrollIntoView({ block: 'nearest' });
	}, [hover]);

	const toggle = () => {
		setHover(index);
		setOpen((o) => !o);
	};
	const pick = (i: number) => {
		onPick(i);
		setOpen(false);
	};
	// 둘러보기의 ← → ESC 단축키보다 목록 조작을 먼저 받는다.
	const keys = (e: KeyEvent) => {
		const move: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
		if (e.key === 'Escape' && open) setOpen(false);
		else if (e.key in move) {
			if (!open) return toggle();
			setHover((h) => (h + move[e.key] + places.length) % places.length);
		} else if ((e.key === 'Enter' || e.key === ' ') && open) pick(hover);
		else if (e.key === 'Home' && open) setHover(0);
		else if (e.key === 'End' && open) setHover(places.length - 1);
		else if (!(open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))) return;
		e.preventDefault();
		e.stopPropagation();
	};
	const row = (p: Place, i: number) => (
		<li
			key={p.id}
			id={`${id}-${i}`}
			data-i={i}
			role="option"
			aria-selected={i === index}
			className={styles.option}
			data-hover={i === hover || undefined}
			onPointerEnter={() => setHover(i)}
			onClick={() => pick(i)}
		>
			{i < FEATURED.length ? <span className={styles.optionTile} style={{ backgroundImage: `url(/jamsil/tour/${p.id}.webp)` }} /> : <span className={styles.optionNo}>{pad(i + 1)}</span>}
			<span className={styles.optionText}>
				<strong>{p.title}</strong>
				{p.area !== p.title && <small>{p.area}</small>}
			</span>
		</li>
	);

	return (
		<div ref={rootRef} className={styles.picker} onKeyDown={keys}>
			<button
				type="button"
				className={styles.pickerButton}
				onClick={toggle}
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-controls={`${id}-list`}
				aria-label={`장소 고르기, 지금 ${label(places[index] ?? FEATURED[0])}`}
			>
				<span className={styles.pickerNo}>{pad(index + 1)}</span>
				<span className={styles.pickerName}>{label(places[index] ?? FEATURED[0])}</span>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="m7 10 5 5 5-5" />
				</svg>
			</button>
			{open && (
				<div className={styles.panel}>
					<ul ref={listRef} id={`${id}-list`} role="listbox" aria-label="장소" className={styles.options}>
						<li role="presentation" className={styles.group}>
							추천 장소
						</li>
						{places.slice(0, FEATURED.length).map(row)}
						<li role="presentation" className={styles.group}>
							모든 시점 {places.length - FEATURED.length}곳
						</li>
						{places.slice(FEATURED.length).map((p, i) => row(p, i + FEATURED.length))}
					</ul>
				</div>
			)}
		</div>
	);
}

// 홈과 같은 캔버스 위에 덮는 둘러보기 화면. 카메라 이동은 모형 스크립트(window.blogTour)가 맡는다.
export default function Tour({ api, open, flying, onClose }: Props) {
	const stageRef = useRef<HTMLDivElement>(null);
	const ctl = useRef<Controls | null>(null);
	const closeRef = useRef(onClose);
	const [places, setPlaces] = useState<Place[]>(FEATURED);
	const [index, setIndex] = useState(0);
	const [zoom, setZoom] = useState(1);
	const [detail, setDetail] = useState(false);
	const [note, setNote] = useState('');
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		closeRef.current = onClose;
	});

	useEffect(() => {
		const stage = stageRef.current;
		if (!stage) return;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)');
		const pointers = new Map<number, { x: number; y: number }>();
		let list = FEATURED;
		let index = 0,
			z = 1,
			x = 0.5,
			y = 0.5,
			yaw = 0,
			pitch = 0,
			detail = false,
			active = false;
		let last: { id: string; pose: number[] } | null = null;
		let stop = () => {};
		let drag: {
			mx: number;
			my: number;
			dist: number;
			x: number;
			y: number;
			z: number;
			yaw: number;
			pitch: number;
			dx: number;
			dy: number;
			start: number;
			multi: boolean;
		} | null = null;
		let prior: { t: number; x: number; y: number } | null = null;
		let noteTimer = 0;

		const send = (animated: boolean) => {
			stop();
			const scene = api();
			if (!active || !scene) return;
			const id = list[index].id;
			const pose = [z, x - 0.5, y - 0.5, yaw, pitch];
			if (!animated || reduced.matches || last?.id !== id) {
				scene.set(id, ...pose);
				last = { id, pose };
				return;
			}
			stop = tween(last.pose, pose, (p) => {
				last = { id, pose: p };
				scene.set(id, ...p);
			});
		};
		const move = (animated = true) => {
			const w = stage.clientWidth,
				h = stage.clientHeight;
			if (!w || !h) return;
			const s = Math.max(w / 1280, h / 720);
			const px = w / (2 * 1280 * s * z),
				py = h / (2 * 720 * s * z);
			x = clamp(x, px, 1 - px);
			y = clamp(y, py, 1 - py);
			send(animated);
			setZoom(z);
			setDetail(detail);
		};
		const reset = () => {
			z = 1;
			x = y = 0.5;
			yaw = pitch = 0;
			detail = false;
		};
		const select = (i: number) => {
			index = (i + list.length) % list.length;
			reset();
			setIndex(index);
			move(false);
		};
		const zoomTo = (next: number, fx = 0.5, fy = 0.5, animated = true) => {
			const old = z;
			z = clamp(next, 1, 3);
			const a = stage.clientWidth / stage.clientHeight;
			x += (fx - 0.5) * Math.min(1, (a * 9) / 16) * (1 / old - 1 / z);
			y += (fy - 0.5) * Math.min(1, 16 / 9 / a) * (1 / old - 1 / z);
			if (z === 1) x = y = 0.5;
			detail = false;
			move(animated);
		};
		const home = () => {
			reset();
			move();
		};
		const adjust = (n: number) => zoomTo(Math.round((z + n * 0.5) * 10) / 10);
		const find = () => {
			if (detail) return home();
			const p = list[index];
			const narrow = p.id === 'passage' && stage.clientWidth <= 660;
			z = p.zoom;
			x = p.x;
			y = narrow ? 0.49 : p.y;
			yaw = pitch = 0;
			detail = true;
			move();
		};
		const save = () => {
			const scene = api();
			if (!scene) return;
			setSaving(true);
			scene.photo((blob) => {
				setSaving(false);
				if (blob) {
					const a = document.createElement('a');
					a.href = URL.createObjectURL(blob);
					a.download = `Deep-Thought-${list[index].id}.png`;
					a.click();
					setTimeout(() => URL.revokeObjectURL(a.href), 30000);
				}
				setNote(blob ? '사진을 담았어요' : '사진을 만들 수 없어요');
				clearTimeout(noteTimer);
				noteTimer = window.setTimeout(() => setNote(''), 1900);
			});
		};
		const show = (on: boolean) => {
			active = on;
			stop();
			if (!on) return;
			list = allPlaces(api()?.views);
			setPlaces(list);
			last = null;
			select(index);
		};

		const measure = () => {
			const [a, b] = [...pointers.values()];
			return b
				? {
						mx: (a.x + b.x) / 2,
						my: (a.y + b.y) / 2,
						dist: Math.max(3, Math.hypot(a.x - b.x, a.y - b.y)),
					}
				: { mx: a.x, my: a.y, dist: 0 };
		};
		const begin = () => {
			const { mx, my, dist } = measure();
			drag = {
				mx,
				my,
				dist,
				x,
				y,
				z,
				yaw,
				pitch,
				dx: 0,
				dy: 0,
				start: performance.now(),
				multi: !!dist,
			};
		};
		const down = (e: PointerEvent) => {
			if (![0, 2].includes(e.button) || pointers.size >= 2) return;
			stage.setPointerCapture(e.pointerId);
			stage.toggleAttribute('data-held', true);
			pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
			begin();
		};
		const drift = (e: PointerEvent) => {
			if (!pointers.has(e.pointerId) || !drag) return;
			pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
			const p = measure(),
				w = stage.clientWidth,
				h = stage.clientHeight;
			const dx = (drag.dx = p.mx - drag.mx),
				dy = (drag.dy = p.my - drag.my);
			if (p.dist && drag.dist) z = clamp((drag.z * p.dist) / drag.dist, 1, 3);
			// 한 손가락(왼쪽 버튼)은 돌리기, 오른쪽 버튼·Shift·두 손가락은 확대한 화면 옮기기
			if (!drag.multi && !e.shiftKey && !(e.buttons & 2)) {
				yaw = drag.yaw - (dx / w) * 2.2;
				pitch = clamp(drag.pitch + (dy / h) * 1.3, -1.48, 1.48);
			} else if (drag.z > 1.001 || p.dist) {
				x = drag.x - dx / (Math.max(w, (h * 16) / 9) * z);
				y = drag.y - dy / (Math.max(h, (w * 9) / 16) * z);
			}
			if (Math.abs(dx) + Math.abs(dy) > 5 || p.dist) detail = false;
			move(false);
		};
		const up = (e: PointerEvent) => {
			if (!pointers.delete(e.pointerId) || !drag) return;
			if (pointers.size) {
				begin();
				drag.multi = true;
				return;
			}
			stage.toggleAttribute('data-held', false);
			if (e.type === 'pointerup' && !drag.multi && Math.hypot(drag.dx, drag.dy) < 5 && performance.now() - drag.start < 320) {
				const now = performance.now();
				if (prior && now - prior.t < 330 && Math.hypot(e.clientX - prior.x, e.clientY - prior.y) < 28) {
					const box = stage.getBoundingClientRect();
					zoomTo(z > 1 ? 1 : 2.1, (e.clientX - box.x) / box.width, (e.clientY - box.y) / box.height);
					prior = null;
				} else prior = { t: now, x: e.clientX, y: e.clientY };
			}
			drag = null;
		};
		const wheel = (e: WheelEvent) => {
			if (e.ctrlKey) return;
			e.preventDefault();
			const box = stage.getBoundingClientRect();
			zoomTo(z * Math.exp(-clamp(e.deltaY, -150, 150) * 0.0024), (e.clientX - box.x) / box.width, (e.clientY - box.y) / box.height, false);
		};
		const keys = (e: KeyboardEvent) => {
			if (!active || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element)?.closest?.('input,textarea,select')) return;
			const actions: Record<string, () => void> = {
				ArrowLeft: () => select(index - 1),
				ArrowRight: () => select(index + 1),
				'+': () => adjust(1),
				'=': () => adjust(1),
				'-': () => adjust(-1),
				'0': home,
				Home: home,
				Escape: () => closeRef.current(),
			};
			if (Object.hasOwn(actions, e.key)) {
				e.preventDefault();
				actions[e.key]();
			}
		};
		const blockMenu = (e: Event) => e.preventDefault();

		stage.addEventListener('pointerdown', down);
		stage.addEventListener('pointermove', drift);
		for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stage.addEventListener(type, up);
		stage.addEventListener('wheel', wheel, { passive: false });
		stage.addEventListener('contextmenu', blockMenu);
		document.addEventListener('keydown', keys);
		const observer = new ResizeObserver(() => move(false));
		observer.observe(stage);
		ctl.current = {
			show,
			select,
			step: (n) => select(index + n),
			adjust,
			home,
			find,
			save,
		};

		return () => {
			stop();
			clearTimeout(noteTimer);
			observer.disconnect();
			document.removeEventListener('keydown', keys);
			stage.removeEventListener('pointerdown', down);
			stage.removeEventListener('pointermove', drift);
			for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) stage.removeEventListener(type, up);
			stage.removeEventListener('wheel', wheel);
			stage.removeEventListener('contextmenu', blockMenu);
			ctl.current = null;
		};
	}, [api]);

	useEffect(() => {
		ctl.current?.show(open);
	}, [open]);

	const place = places[index] ?? FEATURED[0];
	return (
		<section className={styles.tour} data-open={open} data-flying={flying} aria-label="잠실 둘러보기" aria-hidden={!open} inert={!open}>
			<div ref={stageRef} className={styles.stage} role="img" aria-label={place.title} />

			<div className={styles.top}>
				<button type="button" className={styles.exit} onClick={onClose}>
					<Mark size={23} />
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="m15 6-6 6 6 6" />
					</svg>
					<span>홈으로</span>
				</button>
				<PlacePicker places={places} index={index} onPick={(i) => ctl.current?.select(i)} />
				<div className={styles.lens} role="group" aria-label="확대와 축소">
					<button type="button" onClick={() => ctl.current?.adjust(-1)} disabled={zoom <= 1.001} aria-label="축소">
						−
					</button>
					<button type="button" className={styles.readout} onClick={() => ctl.current?.home()} aria-label="배율, 누르면 처음 구도로">
						{zoom.toFixed(1)}×
					</button>
					<button type="button" onClick={() => ctl.current?.adjust(1)} disabled={zoom >= 2.999} aria-label="확대">
						+
					</button>
				</div>
				<button type="button" className={styles.save} onClick={() => ctl.current?.save()} disabled={saving} aria-label="지금 화면을 사진으로 저장">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M4 8h3l2-3h6l2 3h3v11H4z" />
						<circle cx="12" cy="13" r="3.5" />
					</svg>
				</button>
				{note && (
					<span className={styles.note} role="status">
						{note}
					</span>
				)}
			</div>

			<div className={styles.arrows}>
				<button type="button" onClick={() => ctl.current?.step(-1)} aria-label="이전 장소">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="m15 6-6 6 6 6" />
					</svg>
				</button>
				<button type="button" onClick={() => ctl.current?.step(1)} aria-label="다음 장소">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="m9 6 6 6-6 6" />
					</svg>
				</button>
			</div>

			<div className={styles.caption}>
				<div className={styles.copy}>
					<p className={styles.kicker}>
						<span className={styles.order}>
							{pad(index + 1)} / {pad(places.length)}
						</span>
						<i aria-hidden="true" />
						{place.area}
					</p>
					<h2>{place.title}</h2>
					<p>{place.text}</p>
				</div>
				<button type="button" className={styles.target} onClick={() => ctl.current?.find()} aria-pressed={detail}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<circle cx="11" cy="11" r="6" />
						<path d={detail ? 'm20 20-4.2-4.2M8.5 11h5' : 'm20 20-4.2-4.2M8.5 11h5M11 8.5v5'} />
					</svg>
					<span>{detail ? '원래 구도' : `${place.detail} 확대`}</span>
				</button>
			</div>

			<div className={styles.strip}>
				{FEATURED.map((p, i) => (
					<button key={p.id} type="button" className={styles.thumb} aria-pressed={i === index} aria-label={`${p.title} 보기`} onClick={() => ctl.current?.select(i)}>
						<span className={styles.tile} style={{ backgroundImage: `url(/jamsil/tour/${p.id}.webp)` }} />
						{p.tab}
					</button>
				))}
			</div>
		</section>
	);
}
