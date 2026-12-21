import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { getPosts } from '@/lib/posts';

// 링크 공유 미리보기. 화면과 달리 한 장의 그림이라 표지 위 글자를 여기서 박아 넣는다.
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = '글 표지';

const font = readFile(path.join(process.cwd(), 'node_modules/pretendard/dist/public/static/Pretendard-SemiBold.otf'));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params;
	const post = getPosts().find((p) => p.slug === slug);
	// 표지가 없는 초안은 사이트 바탕색만 그린다. ImageResponse는 webp를 못 읽어서 png로 바꿔 넘긴다.
	const cover = post?.image
		? await sharp(path.join(process.cwd(), 'public', post.image))
				.resize(size.width, size.height, { fit: 'cover' })
				.png()
				.toBuffer()
		: null;

	return new ImageResponse(
		<div style={{ position: 'relative', display: 'flex', width: '100%', height: '100%', background: '#2a223d' }}>
			{/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse 안에서는 next/image를 쓸 수 없다. */}
			{cover && <img src={`data:image/png;base64,${cover.toString('base64')}`} width={size.width} height={size.height} alt="" style={{ position: 'absolute', inset: 0 }} />}
			{post?.coverTitle && (
				<div style={{ position: 'absolute', left: 84, bottom: 80, display: 'flex', flexDirection: 'column', gap: 10, color: '#1b1830' }}>
					{post.coverLabel && <div style={{ fontSize: 36, letterSpacing: 0 }}>{post.coverLabel}</div>}
					<div style={{ fontSize: 118, lineHeight: 1.05, letterSpacing: -2 }}>{post.coverTitle}</div>
				</div>
			)}
		</div>,
		{ ...size, fonts: [{ name: 'Pretendard', data: await font, weight: 600, style: 'normal' }] },
	);
}
