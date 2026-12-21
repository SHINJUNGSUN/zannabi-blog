import { cacheLife } from 'next/cache';
import { getPosts } from '@/lib/posts';

// 글마다 giscus 토론의 댓글 수(답글 포함). giscus 공개 API는 브라우저에서 부를 수 없어서 서버가 대신 묻고 5분 동안 캐시한다.
export async function GET() {
	return Response.json({ comments: await commentCounts() });
}

async function commentCounts() {
	'use cache';
	cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
	const slugs = getPosts().map((p) => p.slug);
	const counts = await Promise.all(slugs.map(count));
	return Object.fromEntries(slugs.map((slug, i) => [slug, counts[i]]));
}

async function count(slug: string) {
	const params = new URLSearchParams({ repo: 'SHINJUNGSUN/zannabi-blog', term: slug, category: 'Announcements', number: '0', strict: 'true', last: '1' });
	try {
		const res = await fetch(`https://giscus.app/api/discussions?${params}`);
		// 아직 아무도 댓글을 달지 않은 글은 토론이 없어서 404가 온다.
		if (!res.ok) return 0;
		const { discussion } = await res.json();
		return (discussion?.totalCommentCount ?? 0) + (discussion?.totalReplyCount ?? 0);
	} catch {
		return 0;
	}
}
