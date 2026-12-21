'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Counts } from './blog/ViewCount';
import type { PostMeta } from '@/lib/posts';
import { loadStats, loadViews, useLoaded } from './blog/counts';
import styles from './PostRail.module.css';

const SHOWN = 3;

const fullDate = (date: string) => date.replaceAll('-', '.');

type Tab = 'latest' | 'popular';
const TABS: { id: Tab; label: string }[] = [
	{ id: 'latest', label: '최신글' },
	{ id: 'popular', label: '인기글' },
];
const EMPTY = {
	latest: ['첫 글을 준비하고 있어요', '개발하며 배운 것과 일상의 이야기를 기록할게요.'],
	popular: ['아직 인기글이 없어요', '글이 쌓이고 읽히면 많이 본 글을 모아 둘게요.'],
	search: ['맞는 글이 없어요', '다른 단어로 찾아보세요.'],
};

function EmptyMessage({ kind }: { kind: keyof typeof EMPTY }) {
	const [title, text] = EMPTY[kind];
	return (
		<div className={styles.empty}>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				{kind === 'search' ? (
					<path d="M10.5 17a6.5 6.5 0 1 1 0-13 6.5 6.5 0 0 1 0 13ZM15.5 15.5 20 20M8 10.5h5" />
				) : kind === 'latest' ? (
					<path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12h5M10 15.5h5" />
				) : (
					<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" />
				)}
			</svg>
			<strong>{title}</strong>
			<span>{text}</span>
		</div>
	);
}

export default function PostRail({ posts }: { posts: PostMeta[] }) {
	const [query, setQuery] = useState('');
	const [tab, setTab] = useState<Tab>('latest');
	const views = useLoaded(loadViews);
	const stats = useLoaded(loadStats);
	if (posts.length === 0) {
		return (
			<aside className={styles.rail} aria-label="블로그 글">
				<EmptyMessage kind="latest" />
			</aside>
		);
	}

	const q = query.trim().toLowerCase();
	// 인기글은 한 번 이상 읽힌 글을 조회수 순으로 보여 준다. 집계 저장소가 없으면 비어 있다.
	const popular = views ? posts.filter((p) => views[p.slug] > 0).sort((a, b) => views[b.slug] - views[a.slug]) : [];
	const found = q ? posts.filter((p) => `${p.title} ${p.description} ${p.subcategory} ${p.tags.join(' ')}`.toLowerCase().includes(q)) : tab === 'latest' ? posts : popular;

	return (
		<aside className={styles.rail} aria-label="블로그 글">
			<div className={styles.head}>
				{q ? (
					<h2 className={styles.tab} data-active>
						검색 결과
					</h2>
				) : (
					<div className={styles.tabs} role="group" aria-label="글 목록">
						{TABS.map((t) => (
							<button key={t.id} type="button" className={styles.tab} aria-pressed={tab === t.id} data-active={tab === t.id || undefined} onClick={() => setTab(t.id)}>
								{t.label}
							</button>
						))}
					</div>
				)}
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
						<Link href={`/blog/${p.slug}`} className={styles.entry}>
							<strong>{p.title}</strong>
							<span className={styles.info}>
								<span>
									{p.subcategory ? `${p.subcategory} · ` : ''}
									{fullDate(p.pubDate)}
								</span>
								<Counts views={views?.[p.slug]} comments={stats?.[p.slug]?.comments} likes={stats?.[p.slug]?.likes} />
							</span>
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M8 16 16 8M9 8h7v7" />
							</svg>
						</Link>
					</li>
				))}
				{found.length === 0 && (q || tab === 'latest' || views !== undefined) && (
					<li>
						<EmptyMessage kind={q ? 'search' : tab} />
					</li>
				)}
			</ul>

			<label className={styles.search} role="search">
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<circle cx="11" cy="11" r="6.5" />
					<path d="m16 16 4.5 4.5" />
				</svg>
				<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="글 찾기" aria-label="블로그 글 검색" maxLength={60} />
			</label>
		</aside>
	);
}
