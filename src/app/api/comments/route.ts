import { cacheLife } from 'next/cache';
import { getPosts } from '@/lib/posts';

// 글마다 giscus 토론의 댓글 수(답글 포함)와 좋아요 수. giscus 공개 API는 브라우저에서 부를 수 없어서 서버가 대신 묻고 5분 동안 캐시한다.
export async function GET() {
	return Response.json({ stats: await discussionStats() });
}

async function discussionStats() {
	'use cache';
	cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
	const slugs = getPosts().map((p) => p.slug);
	const stats = await Promise.all(slugs.map(stat));
	return Object.fromEntries(slugs.map((slug, i) => [slug, stats[i]]));
}

// 좋아요는 글에 남긴 반응 가운데 👎·😕를 뺀 나머지다.
const DISLIKE = ['THUMBS_DOWN', 'CONFUSED'];
const NONE = { comments: 0, likes: 0 };

async function stat(slug: string) {
	const params = new URLSearchParams({ repo: 'SHINJUNGSUN/zannabi-blog', term: slug, category: 'Announcements', number: '0', strict: 'true', last: '1' });
	try {
		const res = await fetch(`https://giscus.app/api/discussions?${params}`);
		// 아직 아무도 댓글을 달지 않은 글은 토론이 없어서 404가 온다.
		if (!res.ok) return NONE;
		const { discussion } = await res.json();
		if (!discussion) return NONE;
		const reactions: Record<string, { count: number }> = discussion.reactions ?? {};
		const likes = Object.entries(reactions).reduce((sum, [name, r]) => (DISLIKE.includes(name) ? sum : sum + r.count), 0);
		return { comments: (discussion.totalCommentCount ?? 0) + (discussion.totalReplyCount ?? 0), likes };
	} catch {
		return NONE;
	}
}
