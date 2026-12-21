import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import { SIDE, TOP } from '@/components/Mark';

// 사이트와 블로그 목록의 링크 공유 미리보기. 로딩 화면과 같은 보랏빛 바탕에 마크와 이름을 올린다.
export const siteImageSize = { width: 1200, height: 630 };

const semibold = readFile(path.join(process.cwd(), 'node_modules/pretendard/dist/public/static/Pretendard-SemiBold.otf'));
const bold = readFile(path.join(process.cwd(), 'node_modules/pretendard/dist/public/static/Pretendard-Bold.otf'));

export async function siteImage({ label, title, text }: { label: string; title: string; text: string }) {
	return new ImageResponse(
		<div
			style={{
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'space-between',
				width: '100%',
				height: '100%',
				padding: '76px 84px',
				background: 'radial-gradient(ellipse at 32% 27%, #643d58, #352540 51%, #1c182f)',
				color: '#fff5e9',
			}}
		>
			<div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
				<svg width={72} height={72} viewBox="0 0 32 32">
					<path d={TOP} fill="#ffda9e" fillRule="evenodd" />
					<path d={SIDE} fill="#c6a3e8" />
				</svg>
				<div style={{ fontSize: 44, fontWeight: 700 }}>Deep Thought</div>
			</div>
			<div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
				<div style={{ fontSize: 30, color: '#ffda9e', letterSpacing: 2 }}>{label}</div>
				<div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.1, letterSpacing: -2 }}>{title}</div>
				<div style={{ fontSize: 34, color: '#d9cfe4' }}>{text}</div>
			</div>
			<div style={{ fontSize: 24, color: '#c8bed5', letterSpacing: 4 }}>JAMSIL · 37.51°N 127.10°E</div>
		</div>,
		{
			...siteImageSize,
			fonts: [
				{ name: 'Pretendard', data: await semibold, weight: 600, style: 'normal' },
				{ name: 'Pretendard', data: await bold, weight: 700, style: 'normal' },
			],
		},
	);
}
