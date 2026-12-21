import Icon from '@/components/blog/Icon';
import Lake from '@/components/blog/Lake';
import Visitors from '@/components/blog/Visitors';
import styles from '@/components/blog/blog.module.css';
import { getPosts } from '@/lib/posts';

export default function BlogLayout({ children }: LayoutProps<'/blog'>) {
	return (
		<>
			<Lake empty={getPosts().length === 0} />
			{children}
			<footer className={styles.foot}>
				<small>
					Deep Thought · 잠실, 석촌호수
					<Visitors className={styles.visitors} />
				</small>
				<a href="#">
					맨 위로 <Icon name="top" />
				</a>
			</footer>
		</>
	);
}
