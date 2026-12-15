import type { Metadata } from 'next';
import Sky from '@/components/Sky';
import StatusPill from '@/components/StatusPill';
import { applySky } from '@/components/skyTime';
import './globals.css';

export const metadata: Metadata = {
	metadataBase: new URL('https://deep-thought.space'),
	title: 'Deep Thought',
	description: '신중선의 개인 사이트',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html lang="ko" suppressHydrationWarning>
			<body>
				<script dangerouslySetInnerHTML={{ __html: `(${applySky.toString()})()` }} />
				<Sky />
				<StatusPill />
				{children}
			</body>
		</html>
	);
}
