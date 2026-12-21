import Icon from '@/components/blog/Icon';
import Lake from '@/components/blog/Lake';
import styles from '@/components/blog/blog.module.css';
import { getPosts } from '@/lib/posts';

export default function BlogLayout({ children }: LayoutProps<'/blog'>) {
	return (
		<>
			<Lake empty={getPosts().length === 0} />
			{children}
			<footer className={styles.foot}>
				<small>© 2026 SHIN JUNGSUN. All rights reserved.</small>
				<a href="#">
					맨 위로 <Icon name="top" />
				</a>
			</footer>
		</>
	);
}
