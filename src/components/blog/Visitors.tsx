'use client';

import { loadVisit, useLoaded } from './counts';

// 오늘·전체 방문자. 집계 저장소가 없으면 그리지 않는다.
export default function Visitors({ className }: { className?: string }) {
	const visitors = useLoaded(loadVisit);
	if (!visitors) return null;
	return (
		<span className={className}>
			TODAY {visitors.today.toLocaleString('ko-KR')} · TOTAL {visitors.total.toLocaleString('ko-KR')}
		</span>
	);
}
