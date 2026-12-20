import Link from 'next/link';
import styles from './not-found.module.css';

export default function NotFound() {
	return (
		<main className={styles.page}>
			<p className={styles.code}>404</p>
			<h1>찾는 페이지가 없어요</h1>
			<p>주소가 바뀌었거나 아직 올라오지 않은 글일 수 있어요.</p>
			<div className={styles.links}>
				<Link href="/">홈으로</Link>
				<Link href="/blog">글 목록</Link>
			</div>
		</main>
	);
}
