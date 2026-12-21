import { connection } from 'next/server';
import { getPosts } from '@/lib/posts';
import { allViews } from '@/lib/views';

// 공개 글의 조회수 전체. 홈의 인기글 탭이 쓴다.
export async function GET() {
	await connection();
	const views = await allViews(getPosts().map((p) => p.slug));
	return Response.json({ views }, { headers: { 'Cache-Control': 'no-store' } });
}
