'use client';

import { usePathname } from 'next/navigation';
import sky from './Sky.module.css';
import styles from './HeaderFade.module.css';

// 홈이 아닌 페이지는 스크롤한 글이 고정 헤더 밑으로 비치지 않게 위쪽을 하늘로 덮는다.
// 배경 하늘과 같은 네 겹을 화면 높이로 깔아 두어, 시간대가 바뀌어도 헤더 뒤 색이 하늘과 이어진다.
// 지나온 페이지가 화면 밖에 남아 있을 수 있어서, DOM이 아니라 지금 주소로 판단한다.
export default function HeaderFade() {
	if (usePathname() === '/') return null;
	return (
		<div className={styles.fade} aria-hidden="true">
			<div className={styles.view}>
				<div className={`${sky.layer} ${sky.dawn}`} />
				<div className={`${sky.layer} ${sky.day}`} />
				<div className={`${sky.layer} ${sky.sunset}`} />
				<div className={`${sky.layer} ${sky.night}`} />
			</div>
		</div>
	);
}
