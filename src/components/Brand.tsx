import Image from 'next/image';
import Link from 'next/link';
import mark from '@/app/icon.png';
import styles from './Brand.module.css';

const SUBTITLE = 'SHIN JUNG SUN';

export default function Brand() {
	return (
		<Link href="/" className={styles.brand} aria-label="Deep Thought, 신중선 · 홈으로">
			<Image src={mark} alt="" width={32} height={32} loading="eager" className={styles.mark} />
			<span className={styles.text} aria-hidden="true">
				<span className={styles.title}>DEEP THOUGHT</span>
				{/* 글자를 하나씩 벌려 제목과 같은 너비로 맞춘다 */}
				<span className={styles.subtitle}>
					{[...SUBTITLE].map((ch, i) => (
						<span key={i}>{ch === ' ' ? ' ' : ch}</span>
					))}
				</span>
			</span>
		</Link>
	);
}
