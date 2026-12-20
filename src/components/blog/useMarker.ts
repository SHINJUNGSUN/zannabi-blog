'use client';

import { useLayoutEffect, useRef } from 'react';

// 선택 표시(밑줄·알약)가 늘어나며 옮겨 가는 동작. 시안의 motion.js를 옮겼다.
// 그룹 안의 [aria-pressed=true] 또는 [aria-current=location] 요소를 따라간다.
// 돌려준 두 ref를 그룹 요소와 표시 요소(<i hidden>)에 붙인다.
export function useMarker<T extends HTMLElement>(key: unknown, mode: 'underline' | 'pill' | 'vertical') {
	const group = useRef<T>(null);
	const marker = useRef<HTMLElement>(null);
	const last = useRef<unknown>(undefined);

	useLayoutEffect(() => {
		const box = group.current;
		const mark = marker.current;
		if (!box || !mark) return;
		const sync = (animate: boolean) => {
			const target = box.querySelector<HTMLElement>('[aria-pressed=true],[aria-current=location]');
			if (!target || !box.offsetWidth) {
				mark.hidden = true;
				delete box.dataset.guided;
				return;
			}
			const bounds = box.getBoundingClientRect();
			const old = mark.getBoundingClientRect();
			const next = target.getBoundingClientRect();
			const to = {
				left: `${next.left - bounds.left}px`,
				width: `${next.width}px`,
				top: `${mode === 'underline' ? bounds.height - 2 : next.top - bounds.top}px`,
				height: `${mode === 'underline' ? 2 : next.height}px`,
			};
			const canMove = animate && !mark.hidden && old.width > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
			mark.hidden = false;
			Object.assign(mark.style, to);
			box.dataset.guided = '';
			if (!canMove) return;
			mark.getAnimations().forEach((a) => a.cancel());
			const from = { left: `${old.left - bounds.left}px`, top: `${old.top - bounds.top}px`, width: `${old.width}px`, height: `${old.height}px` };
			if (mode === 'vertical') {
				mark.animate([from, to], { duration: 235, easing: 'cubic-bezier(.22,.76,.25,1)' });
				return;
			}
			const dist = next.left - old.left;
			const stretch = Math.min(Math.abs(dist) * 0.32, 36);
			const mid = { left: `${old.left - bounds.left + dist * 0.55 - stretch * 0.5}px`, width: `${old.width * 0.45 + next.width * 0.55 + stretch}px`, offset: 0.42 };
			mark.animate([from, mid, to], { duration: 310, easing: 'cubic-bezier(.21,.68,.26,1)' });
		};
		sync(last.current !== undefined && last.current !== key);
		last.current = key;
		const observer = new ResizeObserver(() => sync(false));
		observer.observe(box);
		return () => observer.disconnect();
	}, [key, mode]);

	return [group, marker] as const;
}
