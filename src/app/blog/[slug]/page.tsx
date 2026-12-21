import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Comments from '@/components/blog/Comments';
import Cover from '@/components/blog/Cover';
import Icon from '@/components/blog/Icon';
import { Meta, Tags } from '@/components/blog/PostInfo';
import { BackLink, CodeCopy, ShareButton, Toc } from '@/components/blog/ReadingTools';
import styles from '@/components/blog/blog.module.css';
import { formatDate } from '@/lib/format';
import { getPost, getPosts, type PostMeta } from '@/lib/posts';

// 글 전체가 주소(slug)에 달려 있어 공용 뼈대 화면 없이 미리 만든 페이지를 그대로 받는다.
export const instant = false;

// Cache Components는 경로를 하나 이상 미리 만들어야 한다. 초안도 경로는 만들고(배포에서는 404),
// 글이 하나도 없으면 404가 되는 자리 경로 하나를 둔다.
export function generateStaticParams() {
	const slugs = getPosts({ drafts: true }).map(({ slug }) => ({ slug }));
	return slugs.length ? slugs : [{ slug: 'empty' }];
}

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
	const post = await getPost((await params).slug);
	if (!post) return {};
	const url = `/blog/${post.slug}`;
	return {
		title: `${post.title} · Deep Thought`,
		description: post.description,
		alternates: { canonical: url, types: { 'application/rss+xml': '/rss.xml' } },
		openGraph: {
			type: 'article',
			siteName: 'Deep Thought',
			locale: 'ko_KR',
			url,
			title: post.title,
			description: post.description,
			publishedTime: post.pubDate,
			authors: ['SHIN JUNGSUN'],
			tags: post.tags,
		},
	};
}

// 태그가 겹칠수록, 같은 하위 분류일수록 가까운 글로 본다.
function related(post: PostMeta, posts: PostMeta[]) {
	const score = (o: PostMeta) =>
		3 * o.tags.filter((t) => post.tags.includes(t)).length + Number(o.category === post.category) + 2 * Number(o.category === post.category && o.subcategory === post.subcategory);
	return posts
		.filter((o) => o.slug !== post.slug)
		.sort((a, b) => score(b) - score(a))
		.slice(0, 2);
}

export default async function PostPage({ params }: PageProps<'/blog/[slug]'>) {
	const post = await getPost((await params).slug);
	if (!post) notFound();
	const others = related(post, getPosts());
	// 검색엔진이 글의 제목·날짜·작성자를 읽어 가는 구조화 데이터.
	const url = `https://deep-thought.space/blog/${post.slug}`;
	const jsonLd = {
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: post.title,
		description: post.description,
		datePublished: post.pubDate,
		inLanguage: 'ko',
		url,
		mainEntityOfPage: url,
		image: `${url}/opengraph-image`,
		keywords: post.tags.join(', '),
		author: { '@type': 'Person', name: 'SHIN JUNGSUN', url: 'https://deep-thought.space' },
	};

	return (
		<main className={`${styles.page} ${styles.wrap} ${styles.reading}`}>
			<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
			<div className={styles.articleBar}>
				<BackLink />
				<ShareButton />
			</div>

			<div className={styles.columns}>
				<article className={`${styles.story} ${post.category === '일상' ? styles.essay : ''}`}>
					<h1>{post.title}</h1>
					<Meta post={post} author />
					<Tags tags={post.tags} />
					{post.toc.length > 0 && (
						<details className={styles.compactToc}>
							<summary>
								<Icon name="toc" />
								목차
								<Icon name="down" />
							</summary>
							<Toc toc={post.toc} compact />
						</details>
					)}
					{post.image && (
						<div className={styles.cover}>
							<Cover post={post} alt={post.alt} priority sizes="(max-width: 960px) 92vw, 720px" />
						</div>
					)}
					<div className={styles.prose} data-prose>
						{post.description && <p className={styles.lead}>{post.description}</p>}
						<div dangerouslySetInnerHTML={{ __html: post.html }} />
					</div>
					{!post.draft && <Comments slug={post.slug} />}
					<div className={styles.after}>
						<BackLink />
						<a href="#">
							맨 위로 <Icon name="top" />
						</a>
					</div>
				</article>

				{post.toc.length > 0 && (
					<div className={styles.side}>
						<div className={`${styles.panel} ${styles.toc}`}>
							<h2>
								<Icon name="toc" />
								목차
							</h2>
							<Toc toc={post.toc} />
						</div>
					</div>
				)}
			</div>

			{others.length > 0 && (
				<section className={styles.related}>
					<h2>함께 읽으면 좋은 글</h2>
					{others.map((o) => (
						<Link key={o.slug} href={`/blog/${o.slug}`}>
							<div className={styles.relatedThumb}>
								<Cover post={o} sizes="112px" />
							</div>
							<div>
								<small>
									{o.category} · {formatDate(o.pubDate)}
								</small>
								<h3>{o.title}</h3>
							</div>
							<Icon name="right" />
						</Link>
					))}
				</section>
			)}
			<CodeCopy />
		</main>
	);
}
