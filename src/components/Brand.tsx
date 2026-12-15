import Link from 'next/link';
import Mark from './Mark';
import styles from './Brand.module.css';

export default function Brand() {
	return (
		<Link href="/" className={styles.brand} aria-label="Deep Thought 홈으로">
			<Mark size={22} className={styles.mark} />
			<span className={styles.title} aria-hidden="true">
				DEEP THOUGHT
			</span>
		</Link>
	);
}
