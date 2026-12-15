import Image from 'next/image';
import Link from 'next/link';
import mark from '@/app/icon.png';
import styles from './Brand.module.css';

export default function Brand() {
	return (
		<Link href="/" className={styles.brand} aria-label="Deep Thought 홈으로">
			<Image src={mark} alt="" width={20} height={20} loading="eager" className={styles.mark} />
			<span className={styles.title} aria-hidden="true">
				DEEP THOUGHT
			</span>
		</Link>
	);
}
