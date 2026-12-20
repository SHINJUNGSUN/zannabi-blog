'use client';

import { usePathname } from 'next/navigation';
import styles from './HeaderFade.module.css';

// 홈이 아닌 페이지는 스크롤한 글이 고정 헤더 밑으로 비치지 않게 위쪽을 어둡게 덮는다.
// 지나온 페이지가 화면 밖에 남아 있을 수 있어서, DOM이 아니라 지금 주소로 판단한다.
export default function HeaderFade() {
	return usePathname() === '/' ? null : <div className={styles.fade} aria-hidden="true" />;
}
