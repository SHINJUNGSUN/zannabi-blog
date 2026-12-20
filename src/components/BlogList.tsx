'use client';

import Link from 'next/link';
import { useState } from 'react';
import { formatDate } from '@/lib/format';
import type { PostMeta } from '@/lib/posts';
import styles from './BlogList.module.css';

const ALL = '전체';

export default function BlogList({ posts }: { posts: PostMeta[] }) {
	const [category, setCategory] = useState(ALL);
	const categories = [ALL, ...new Set(posts.flatMap((p) => (p.category ? [p.category] : [])))];
	const shown = category === ALL ? posts : posts.filter((p) => p.category === category);

	return (
		<section aria-label="글 목록">
			{categories.length > 2 && (
				<div className={styles.chips} role="group" aria-label="분류">
					{categories.map((c) => (
						<button key={c} type="button" className={styles.chip} aria-pressed={c === category} onClick={() => setCategory(c)}>
							{c}
						</button>
					))}
				</div>
			)}

			{shown.length ? (
				<ul className={styles.list}>
					{shown.map((p) => (
						<li key={p.slug}>
							<Link href={`/blog/${p.slug}`} className={styles.entry}>
								<span className={styles.meta}>
									{p.draft && <b className={styles.draft}>초안</b>}
									{p.category && <span className={styles.category}>{p.category}</span>}
									<time dateTime={p.pubDate}>{formatDate(p.pubDate)}</time>
									<span>{p.minutes}분</span>
								</span>
								<strong>{p.title}</strong>
								{p.description && <span className={styles.description}>{p.description}</span>}
							</Link>
						</li>
					))}
				</ul>
			) : (
				<div className={styles.empty}>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12h5M10 15.5h5" />
					</svg>
					<strong>아직 쓴 글이 없어요</strong>
					<span>첫 글을 준비하고 있어요. 곧 이곳에 올라와요.</span>
				</div>
			)}
		</section>
	);
}
