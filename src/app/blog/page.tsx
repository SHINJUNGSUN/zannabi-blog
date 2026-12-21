import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import Archive, { LiveArchive } from '@/components/blog/Archive';
import Icon from '@/components/blog/Icon';
import styles from '@/components/blog/blog.module.css';
import { getPosts, getSearchText } from '@/lib/posts';

export const metadata: Metadata = {
	title: 'Blog · Deep Thought',
	description: 'AI Product Engineer 신중선의 테크와 일상 이야기',
	// 태그·분류로 거른 주소(?tag= 등)도 목록 한 페이지로 본다.
	alternates: { canonical: '/blog', types: { 'application/rss+xml': '/rss.xml' } },
	openGraph: { type: 'website', siteName: 'Deep Thought', locale: 'ko_KR', url: '/blog', title: 'Blog · Deep Thought', description: 'AI Product Engineer 신중선의 테크와 일상 이야기' },
};

export default function Blog() {
	const posts = getPosts().map((post) => ({ ...post, text: getSearchText(post.slug) }));
	if (posts.length === 0) {
		return (
			<main className={`${styles.page} ${styles.wrap} ${styles.firstPost}`}>
				<h1>첫 글을 준비하고 있어요</h1>
				<p>이곳에 개발하면서 배운 것과 일상의 이야기를 기록할게요.</p>
				<Link href="/">
					잠실 둘러보기 <Icon name="right" />
				</Link>
			</main>
		);
	}
	return (
		<main className={`${styles.page} ${styles.wrap}`}>
			{/* 정적 HTML에는 전체 목록이 들어가고, 브라우저에서 주소의 검색 조건을 읽어 다시 거른다. */}
			<Suspense fallback={<Archive posts={posts} />}>
				<LiveArchive posts={posts} />
			</Suspense>
		</main>
	);
}
