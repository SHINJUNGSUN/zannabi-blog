'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './MenuBar.module.css';

const MENUS = [
	{ href: '/', label: 'Home' },
	{ href: '/blog', label: 'Blog' },
	{ href: '/portfolio', label: 'Portfolio' },
	{ href: '/about', label: 'About' },
];

export default function MenuBar() {
	const pathname = usePathname();

	return (
		<nav className={styles.bar} aria-label="메인 메뉴">
			{MENUS.map(({ href, label }) => {
				const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
				return (
					<Link key={href} href={href} className={styles.item} aria-current={active ? 'page' : undefined}>
						{label}
					</Link>
				);
			})}
		</nav>
	);
}
