import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { JetBrains_Mono } from 'next/font/google';
import Brand from '@/components/Brand';
import HeaderFade from '@/components/HeaderFade';
import HeaderFrame from '@/components/HeaderFrame';
import MenuBar from '@/components/MenuBar';
import Sky from '@/components/Sky';
import StatusPill from '@/components/StatusPill';
import VisitBeacon from '@/components/VisitBeacon';
import { applySky } from '@/components/skyTime';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';

const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
	metadataBase: new URL('https://deep-thought.space'),
	title: 'Deep Thought',
	description: 'AI Product Engineer 신중선의 개인 사이트',
	openGraph: { type: 'website', siteName: 'Deep Thought', locale: 'ko_KR' },
	twitter: { card: 'summary_large_image' },
	alternates: { types: { 'application/rss+xml': '/rss.xml' } },
	verification: { other: { 'naver-site-verification': 'be210a5940ac2c67d682e36441a60b385f3354a5' } },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html lang="ko" className={mono.variable} suppressHydrationWarning>
			<body>
				<script dangerouslySetInnerHTML={{ __html: `(${applySky.toString()})()` }} />
				<Sky />
				<HeaderFade />
				<HeaderFrame>
					<Brand />
					<StatusPill />
					<MenuBar />
				</HeaderFrame>
				{children}
				<Analytics />
				<VisitBeacon />
			</body>
		</html>
	);
}
