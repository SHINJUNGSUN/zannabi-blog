import type { Metadata } from 'next';
import Diorama from '@/components/Diorama';
import PostRail from '@/components/PostRail';
import { getPosts } from '@/lib/posts';

export const metadata: Metadata = {
	description: 'AI Product Engineer 신중선의 개인 사이트. Java, Spring, 웹 서버의 동작을 직접 실험하고 확인한 결과를 블로그에 기록합니다.',
	alternates: { canonical: '/', types: { 'application/rss+xml': '/rss.xml' } },
};

export default function Home() {
	return (
		<main>
			<h1 className="sr-only">Deep Thought, 신중선의 개인 사이트</h1>
			<Diorama>
				<PostRail posts={getPosts()} />
			</Diorama>
		</main>
	);
}
