import { connection } from 'next/server';
import { countVisit, visitors } from '@/lib/views';

// 사이트를 처음 열 때 한 번 불러 오늘·전체 방문자를 센다. GET은 세지 않고 지금 값만 돌려준다.
export async function POST(request: Request) {
	const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '';
	return Response.json({ visitors: await countVisit(ip, request.headers.get('user-agent') ?? '') });
}

export async function GET() {
	await connection();
	return Response.json({ visitors: await visitors() }, { headers: { 'Cache-Control': 'no-store' } });
}
