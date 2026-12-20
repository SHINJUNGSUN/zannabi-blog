'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Heading } from '@/lib/posts';
import { QUERY_KEY } from './Archive';
import Icon from './Icon';
import { useMarker } from './useMarker';
import styles from './blog.module.css';

// 스크롤 위치에 맞춰 지금 읽는 문단을 목차에 표시한다.
function useActive(toc: Heading[]) {
	const [active, setActive] = useState(toc[0]?.id ?? '');
	useEffect(() => {
		const follow = () => {
			const headings = toc.map((h) => document.getElementById(h.id)).filter((el) => el !== null);
			// 맨 아래까지 내리면 마지막 문단이 위쪽에 닿지 않아도 마지막 항목을 표시한다.
			const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
			const passed = bottom ? headings.length - 1 : headings.findLastIndex((h) => h.getBoundingClientRect().top < innerHeight * 0.3);
			setActive(headings[Math.max(0, passed)]?.id ?? '');
		};
		follow();
		window.addEventListener('scroll', follow, { passive: true });
		window.addEventListener('resize', follow);
		return () => {
			window.removeEventListener('scroll', follow);
			window.removeEventListener('resize', follow);
		};
	}, [toc]);
	return active;
}

export function Toc({ toc, compact = false }: { toc: Heading[]; compact?: boolean }) {
	const active = useActive(toc);
	const [nav, mark] = useMarker<HTMLElement>(active, 'vertical');
	return (
		<nav
			ref={nav}
			aria-label="글 목차"
			onClick={(e) => {
				// 접힌 목차(모바일)는 항목을 고르면 닫는다.
				if (compact && (e.target as HTMLElement).closest('a')) e.currentTarget.closest('details')?.removeAttribute('open');
			}}
		>
			{toc.map((h) => (
				<a key={h.id} href={`#${h.id}`} aria-current={!compact && h.id === active ? 'location' : undefined}>
					{h.text}
				</a>
			))}
			{!compact && <i className={styles.marker} ref={mark} hidden aria-hidden="true" />}
		</nav>
	);
}

async function copyText(text: string) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		// 클립보드 API가 막힌 환경에서는 예전 방식으로 복사하고, 그것도 안 되면 직접 복사하도록 보여 준다.
		const field = document.createElement('textarea');
		field.value = text;
		field.readOnly = true;
		field.style.cssText = 'position:fixed;top:0;left:-999em';
		document.body.append(field);
		field.select();
		let copied = false;
		try {
			copied = document.execCommand('copy');
		} catch {}
		field.remove();
		if (!copied) window.prompt('선택한 내용을 복사해 주세요.', text);
		return copied;
	}
}

// 복사에 성공하면 2초 동안 체크 표시와 '복사 완료'를 보여 준다.
function flash(button: HTMLElement, status: HTMLElement | null, what: string) {
	const label = button.querySelector('span');
	if (!label) return;
	const original = label.dataset.label ?? label.textContent ?? '';
	label.dataset.label = original;
	button.classList.add('copied');
	label.textContent = '복사 완료';
	if (status) status.textContent = `${what}를 복사했어요.`;
	clearTimeout(Number(button.dataset.timer));
	button.dataset.timer = String(
		window.setTimeout(() => {
			button.classList.remove('copied');
			label.textContent = original;
			if (status) status.textContent = '';
		}, 2000),
	);
}

export function ShareButton() {
	return (
		<button
			type="button"
			className={styles.copy}
			onClick={async (e) => {
				const button = e.currentTarget;
				const url = new URL(location.href);
				url.search = '';
				url.hash = '';
				if (await copyText(url.href)) flash(button, document.getElementById('copy-status'), '링크');
			}}
		>
			<Icon name="link" />
			<Icon name="check" className="check" />
			<span>링크 복사</span>
		</button>
	);
}

// 본문(마크다운 HTML) 안의 코드 복사 버튼을 맡는다.
export function CodeCopy() {
	useEffect(() => {
		const onClick = async (e: MouseEvent) => {
			const button = (e.target as HTMLElement).closest<HTMLElement>('[data-prose] .copy');
			const code = button?.closest('.snippet')?.querySelector('code')?.textContent;
			if (!button || code == null) return;
			if (await copyText(code)) flash(button, document.getElementById('copy-status'), '코드');
		};
		document.addEventListener('click', onClick);
		return () => document.removeEventListener('click', onClick);
	}, []);
	return <div id="copy-status" className={styles.status} role="status" />;
}

// 목록에서 고른 검색 조건이 있으면 그 조건으로 돌아간다.
export function BackLink() {
	const [query, setQuery] = useState('');
	useEffect(() => {
		try {
			// eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage는 브라우저에서만 읽을 수 있다.
			setQuery(sessionStorage.getItem(QUERY_KEY) ?? '');
		} catch {}
	}, []);
	return (
		<Link href={`/blog${query}`}>
			<Icon name="back" />글 목록
		</Link>
	);
}
