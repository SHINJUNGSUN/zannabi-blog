'use client';

import { usePathname } from 'next/navigation';
import styles from './Lake.module.css';

// 블로그 화면 아래에 깔리는 석촌호수 스카이라인. 하늘색은 <html data-sky>를 따른다. 시안 v37 horizon.css를 옮겼다.
// 지나온 페이지가 화면 밖에 남아 있을 수 있어서, 글 읽기 여부는 DOM이 아니라 지금 주소로 판단한다.
export default function Lake({ empty }: { empty: boolean }) {
	const reading = usePathname().startsWith('/blog/');
	return (
		<div className={styles.lake} data-reading={reading || undefined} data-empty={(empty && !reading) || undefined} aria-hidden="true">
			<div className={styles.glow} />
			<div className={styles.shore} />
			<div className={styles.paper} />
		</div>
	);
}
