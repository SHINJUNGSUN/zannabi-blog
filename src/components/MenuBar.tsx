'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import styles from './MenuBar.module.css';

const MENUS = [
	{ href: '/', label: 'Home' },
	{ href: '/blog', label: 'Blog' },
	{ href: '/portfolio', label: 'Portfolio' },
	{ href: '/about', label: 'About' },
];

export default function MenuBar() {
	const pathname = usePathname();
	const [open, setOpen] = useState(false);

	return (
		<div className={`${styles.wrap} ${open ? styles.open : ''}`}>
			<button
				type="button"
				className={styles.toggle}
				aria-label={open ? '메뉴 닫기' : '메뉴 열기'}
				aria-expanded={open}
				aria-controls="main-menu"
				onClick={() => setOpen((v) => !v)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d={open ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} />
				</svg>
			</button>
			<nav id="main-menu" className={styles.bar} aria-label="메인 메뉴">
				{MENUS.map(({ href, label }) => {
					const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
					return (
						<Link
							key={href}
							href={href}
							className={styles.item}
							aria-current={active ? 'page' : undefined}
							onClick={() => setOpen(false)}
						>
							{label}
						</Link>
					);
				})}
			</nav>
		</div>
	);
}
