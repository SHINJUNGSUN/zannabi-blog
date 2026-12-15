import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
	metadataBase: new URL('https://deep-thought.space'),
	title: 'Deep Thought',
	description: '신중선의 개인 사이트',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html lang="ko">
			<body>{children}</body>
		</html>
	);
}
