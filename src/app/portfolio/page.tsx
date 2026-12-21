import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '../notice.module.css';

export const metadata: Metadata = {
	title: 'Portfolio · Deep Thought',
};

export default function Portfolio() {
	return (
		<main className={styles.page}>
			<p className={styles.code}>PORTFOLIO</p>
			<h1>준비 중입니다</h1>
			<p>만든 것들을 정리하고 있어요. 그동안 블로그와 잠실 모형을 둘러봐 주세요.</p>
			<div className={styles.links}>
				<Link href="/">홈으로</Link>
				<Link href="/blog">글 목록</Link>
			</div>
		</main>
	);
}
