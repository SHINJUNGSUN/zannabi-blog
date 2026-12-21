'use client';

import { useEffect, useState } from 'react';
import Icon from './Icon';

// 글을 열면 조회수를 한 번 올리고 그 값을 보여 준다. 집계 저장소가 없거나 요청이 실패하면 아무것도 그리지 않는다.
export default function ViewCount({ slug }: { slug: string }) {
	const [views, setViews] = useState<number | null>(null);
	useEffect(() => {
		let live = true;
		fetch(`/api/views/${encodeURIComponent(slug)}`, { method: 'POST' })
			.then((r) => (r.ok ? r.json() : null))
			.then((data) => live && typeof data?.views === 'number' && setViews(data.views))
			.catch(() => {});
		return () => {
			live = false;
		};
	}, [slug]);
	if (views === null) return null;
	return (
		<span aria-label={`조회 ${views.toLocaleString('ko-KR')}회`}>
			<Icon name="eye" />
			{views.toLocaleString('ko-KR')}
		</span>
	);
}
