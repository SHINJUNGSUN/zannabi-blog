'use client';

import { useEffect, useRef, useState, type KeyboardEvent as KeyEvent } from 'react';
import Icon from './Icon';
import styles from './blog.module.css';

export type Order = 'new' | 'old';
const OPTIONS: { value: Order; label: string; hint: string }[] = [
	{ value: 'new', label: '최신순', hint: '최근에 쓴 글부터' },
	{ value: 'old', label: '오래된순', hint: '처음 쓴 글부터' },
];

// 기본 select 목록은 운영체제 모양으로 떠서, 사이트 색에 맞춘 목록을 직접 그린다.
export default function SortMenu({ value, onChange }: { value: Order; onChange: (order: Order) => void }) {
	const [open, setOpen] = useState(false);
	const [hover, setHover] = useState(0);
	const root = useRef<HTMLDivElement>(null);
	const button = useRef<HTMLButtonElement>(null);
	const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];

	useEffect(() => {
		if (!open) return;
		const close = (e: PointerEvent) => {
			if (!root.current?.contains(e.target as Node)) setOpen(false);
		};
		document.addEventListener('pointerdown', close);
		return () => document.removeEventListener('pointerdown', close);
	}, [open]);

	const show = () => {
		setHover(Math.max(0, OPTIONS.indexOf(current)));
		setOpen(true);
	};
	const pick = (order: Order) => {
		onChange(order);
		setOpen(false);
		button.current?.focus();
	};

	const onKey = (e: KeyEvent) => {
		if (!open) {
			if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
				e.preventDefault();
				show();
			}
			return;
		}
		if (e.key === 'Escape' || e.key === 'Tab') {
			if (e.key === 'Escape') e.preventDefault();
			setOpen(false);
		} else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			setHover((hover + (e.key === 'ArrowDown' ? 1 : -1) + OPTIONS.length) % OPTIONS.length);
		} else if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			pick(OPTIONS[hover].value);
		}
	};

	return (
		<div className={styles.sort} ref={root}>
			<button
				ref={button}
				type="button"
				className={styles.sortButton}
				aria-label={`글 정렬: ${current.label}`}
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-controls="blog-sort"
				aria-activedescendant={open ? `blog-sort-${OPTIONS[hover].value}` : undefined}
				role="combobox"
				onClick={() => (open ? setOpen(false) : show())}
				onKeyDown={onKey}
			>
				<Icon name="sort" />
				{current.label}
				<Icon name="down" />
			</button>
			{open && (
				<ul className={styles.sortMenu} id="blog-sort" role="listbox" aria-label="글 정렬">
					{OPTIONS.map((o, i) => (
						<li
							key={o.value}
							id={`blog-sort-${o.value}`}
							role="option"
							aria-selected={o.value === value}
							data-hover={i === hover || undefined}
							onPointerEnter={() => setHover(i)}
							onClick={() => pick(o.value)}
						>
							<span>
								<strong>{o.label}</strong>
								<small>{o.hint}</small>
							</span>
							{o.value === value && <Icon name="check" />}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
