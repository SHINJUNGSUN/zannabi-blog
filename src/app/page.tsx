import type { Metadata } from 'next';
import Diorama from '@/components/Diorama';
import PostRail from '@/components/PostRail';
import { getPosts } from '@/lib/posts';

export const metadata: Metadata = {
	alternates: { canonical: '/' },
};

export default function Home() {
	return (
		<main>
			<Diorama>
				<PostRail posts={getPosts()} />
			</Diorama>
		</main>
	);
}
