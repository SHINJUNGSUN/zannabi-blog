import Diorama from '@/components/Diorama';
import PostRail from '@/components/PostRail';
import { getPosts } from '@/lib/posts';

export default function Home() {
	return (
		<main>
			<Diorama>
				<PostRail posts={getPosts()} />
			</Diorama>
		</main>
	);
}
