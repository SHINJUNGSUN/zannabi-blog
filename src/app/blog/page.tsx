import type { Metadata } from 'next';
import BlogList from '@/components/BlogList';
import { getPosts } from '@/lib/posts';
import styles from './blog.module.css';

export const metadata: Metadata = {
	title: 'Blog · Deep Thought',
	description: '백엔드 개발자 신중선이 만들고 배운 것을 적어 두는 블로그',
};

export default function Blog() {
	return (
		<main className={styles.page}>
			<header className={styles.intro}>
				<p className={styles.kicker}>BLOG</p>
				<h1>만들고 배운 것을 적어 둡니다</h1>
				<p>Java와 Spring을 깊게 파 보고, 운영하며 겪은 일과 새로 배우는 언어를 기록합니다.</p>
			</header>
			<BlogList posts={getPosts()} />
		</main>
	);
}
