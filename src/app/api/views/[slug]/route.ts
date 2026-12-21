import { getPosts } from '@/lib/posts';
import { countView } from '@/lib/views';

// 글을 열 때 한 번 불러 조회수를 올리고 지금 값을 돌려준다. 공개 글이 아닌 주소는 받지 않는다.
export async function POST(request: Request, ctx: RouteContext<'/api/views/[slug]'>) {
	const { slug } = await ctx.params;
	if (!getPosts().some((p) => p.slug === slug)) return Response.json({ views: null }, { status: 404 });
	const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
	const views = await countView(slug, ip, request.headers.get('user-agent') ?? '');
	return Response.json({ views });
}
