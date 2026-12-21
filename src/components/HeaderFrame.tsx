'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

// 홈이 아닌 페이지는 로고·메뉴·날씨를 본문과 같은 폭(최대 1140px)에 맞춘다. 위치는 각 모듈의 [data-wide] 규칙이 정한다.
export default function HeaderFrame({ children }: { children: ReactNode }) {
	return (
		<div data-wide={usePathname() === '/' ? undefined : ''} style={{ display: 'contents' }}>
			{children}
		</div>
	);
}
