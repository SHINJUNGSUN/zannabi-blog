import type { Metadata } from 'next';
import { Suspense } from 'react';
import Archive, { LiveArchive } from '@/components/blog/Archive';
import styles from '@/components/blog/blog.module.css';
import { getPosts, getSearchText } from '@/lib/posts';

export const metadata: Metadata = {
	title: 'Blog · Deep Thought',
	description: '백엔드 개발자 신중선의 테크와 일상 이야기',
};

export default function Blog() {
	const posts = getPosts().map((post) => ({ ...post, text: getSearchText(post.slug) }));
	return (
		<main className={`${styles.page} ${styles.wrap}`}>
			{/* 정적 HTML에는 전체 목록이 들어가고, 브라우저에서 주소의 검색 조건을 읽어 다시 거른다. */}
			<Suspense fallback={<Archive posts={posts} />}>
				<LiveArchive posts={posts} />
			</Suspense>
		</main>
	);
}
