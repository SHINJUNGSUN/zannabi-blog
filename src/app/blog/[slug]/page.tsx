import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatDate } from '@/lib/format';
import { getPost, getPosts } from '@/lib/posts';
import styles from './post.module.css';

// Cache Components는 경로를 하나 이상 미리 만들어야 해서, 글이 모두 초안이어도 경로는 만든다(초안은 배포에서 404).
export function generateStaticParams() {
	return getPosts({ drafts: true }).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
	const post = getPost((await params).slug);
	if (!post) return {};
	return {
		title: `${post.title} · Deep Thought`,
		description: post.description,
		openGraph: { type: 'article', title: post.title, description: post.description, publishedTime: post.pubDate },
	};
}

export default async function PostPage({ params }: PageProps<'/blog/[slug]'>) {
	const post = getPost((await params).slug);
	if (!post) notFound();

	const posts = getPosts();
	const at = posts.findIndex((p) => p.slug === post.slug);
	const newer = posts[at - 1];
	const older = posts[at + 1];

	return (
		<main className={styles.page}>
			<Link href="/blog" className={styles.back}>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="m15 6-6 6 6 6" />
				</svg>
				글 목록
			</Link>

			<article>
				<header className={styles.head}>
					<p className={styles.meta}>
						{post.draft && <b className={styles.draft}>초안</b>}
						{post.category && <span className={styles.category}>{post.category}</span>}
						<time dateTime={post.pubDate}>{formatDate(post.pubDate)}</time>
						<span>{post.minutes}분 읽기</span>
					</p>
					<h1>{post.title}</h1>
					{post.description && <p className={styles.lede}>{post.description}</p>}
				</header>
				<div className={styles.prose} dangerouslySetInnerHTML={{ __html: post.html }} />
			</article>

			{(newer || older) && (
				<nav className={styles.pager} aria-label="이전 글과 다음 글">
					{older ? (
						<Link href={`/blog/${older.slug}`} className={styles.step}>
							<span>이전 글</span>
							<strong>{older.title}</strong>
						</Link>
					) : (
						<span />
					)}
					{newer && (
						<Link href={`/blog/${newer.slug}`} className={`${styles.step} ${styles.next}`}>
							<span>다음 글</span>
							<strong>{newer.title}</strong>
						</Link>
					)}
				</nav>
			)}
		</main>
	);
}
