'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { PostMeta } from '@/lib/posts';
import styles from './PostRail.module.css';

const SHOWN = 3;

const shortDate = (date: string) => date.slice(5).replace('-', '.');

export default function PostRail({ posts }: { posts: PostMeta[] }) {
	const [query, setQuery] = useState('');
	const q = query.trim().toLowerCase();
	const found = q ? posts.filter((p) => `${p.title} ${p.description} ${p.category ?? ''}`.toLowerCase().includes(q)) : posts;

	return (
		<aside className={styles.rail} aria-label="블로그 글">
			<div className={styles.head}>
				<h2 className={styles.tab}>{q ? '검색 결과' : '최신글'}</h2>
				<Link href="/blog" className={styles.all}>
					전체 글
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M8 16 16 8M9 8h7v7" />
					</svg>
				</Link>
			</div>

			<ul className={styles.list}>
				{found.slice(0, SHOWN).map((p) => (
					<li key={p.slug}>
						<Link href="/blog" className={styles.entry}>
							<strong>{p.title}</strong>
							<span>
								{p.category ? `${p.category} · ` : ''}
								{shortDate(p.pubDate)}
							</span>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M8 16 16 8M9 8h7v7" />
							</svg>
						</Link>
					</li>
				))}
				{found.length === 0 && <li className={styles.empty}>{q ? '맞는 글이 없어요' : '아직 글이 없어요'}</li>}
			</ul>

			<label className={styles.search} role="search">
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="11" cy="11" r="6.5" />
					<path d="m16 16 4.5 4.5" />
				</svg>
				<input
					type="search"
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					placeholder="글 제목 찾기"
					aria-label="블로그 글 제목 검색"
					maxLength={60}
				/>
			</label>
		</aside>
	);
}
