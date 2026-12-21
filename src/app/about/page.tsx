import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '../notice.module.css';

export const metadata: Metadata = {
	title: 'About · Deep Thought',
};

export default function About() {
	return (
		<main className={styles.page}>
			<p className={styles.code}>ABOUT</p>
			<h1>준비 중입니다</h1>
			<p>소개 글을 쓰고 있어요. 그동안 블로그와 잠실 모형을 둘러봐 주세요.</p>
			<div className={styles.links}>
				<Link href="/">홈으로</Link>
				<Link href="/blog">글 목록</Link>
			</div>
		</main>
	);
}
