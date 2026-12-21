'use client';

import { useEffect, useState } from 'react';
import { loadStats, useLoaded } from './counts';
import Icon from './Icon';

// 글을 열면 조회수를 한 번 올리고 그 값과 댓글·좋아요 수를 보여 준다. 집계 저장소가 없거나 요청이 실패하면 그리지 않는다.
export default function ViewCount({ slug }: { slug: string }) {
	const [views, setViews] = useState<number | null>(null);
	const stat = useLoaded(loadStats)?.[slug];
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
	return <Counts views={views} comments={stat?.comments} likes={stat?.likes} />;
}

// 댓글과 좋아요는 0이면 감춘다.
export function Counts({ views, comments, likes }: { views?: number | null; comments?: number | null; likes?: number | null }) {
	return (
		<>
			{typeof views === 'number' && (
				<span aria-label={`조회 ${views.toLocaleString('ko-KR')}회`}>
					<Icon name="eye" />
					{views.toLocaleString('ko-KR')}
				</span>
			)}
			{typeof comments === 'number' && comments > 0 && (
				<span aria-label={`댓글 ${comments.toLocaleString('ko-KR')}개`}>
					<Icon name="comment" />
					{comments.toLocaleString('ko-KR')}
				</span>
			)}
			{typeof likes === 'number' && likes > 0 && (
				<span aria-label={`좋아요 ${likes.toLocaleString('ko-KR')}개`}>
					<Icon name="heart" />
					{likes.toLocaleString('ko-KR')}
				</span>
			)}
		</>
	);
}
