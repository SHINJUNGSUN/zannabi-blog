'use client';

import { useEffect, useState } from 'react';

// 조회수·댓글 수·방문자 수를 한 페이지에서 여러 컴포넌트가 써도 요청은 한 번만 보낸다.
type Counts = Record<string, number> | null;
const load = <T>(url: string, field: string, init?: RequestInit): Promise<T | null> =>
	fetch(url, init)
		.then((r) => (r.ok ? r.json() : null))
		.then((data) => data?.[field] ?? null)
		.catch(() => null);

let views: Promise<Counts> | undefined;
let comments: Promise<Counts> | undefined;
let visit: Promise<{ today: number; total: number } | null> | undefined;

export const loadViews = () => (views ??= load<Record<string, number>>('/api/views', 'views'));
export const loadComments = () => (comments ??= load<Record<string, number>>('/api/comments', 'comments'));
// 방문은 페이지를 처음 연 순간 한 번만 센다. 같은 탭에서 다른 페이지로 옮겨도 다시 세지 않는다.
export const loadVisit = () => (visit ??= load('/api/visit', 'visitors', { method: 'POST' }));

export function useLoaded<T>(loader: () => Promise<T>) {
	const [value, setValue] = useState<T | null>(null);
	useEffect(() => {
		let live = true;
		loader().then((v) => live && setValue(v));
		return () => {
			live = false;
		};
	}, [loader]);
	return value;
}
