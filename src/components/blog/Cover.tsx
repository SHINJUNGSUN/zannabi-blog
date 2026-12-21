import Image from 'next/image';
import type { PostMeta } from '@/lib/posts';
import styles from './blog.module.css';

// 표지 그림 위에 라벨과 짧은 제목을 얹는다. 글자를 그림에 박지 않아서 어떤 비율로 잘려도 글자는 잘리지 않는다.
// 부모 칸(.thumb·.cover·.relatedThumb)이 position: relative와 container-type을 가진다.
export default function Cover({ post, sizes, priority, alt = '' }: { post: Pick<PostMeta, 'image' | 'coverLabel' | 'coverTitle'>; sizes: string; priority?: boolean; alt?: string }) {
	if (!post.image) return null;
	return (
		<>
			<Image src={post.image} alt={alt} fill priority={priority} sizes={sizes} />
			{post.coverTitle && (
				<span className={styles.coverText} aria-hidden="true">
					{post.coverLabel && <small>{post.coverLabel}</small>}
					<strong>{post.coverTitle}</strong>
				</span>
			)}
		</>
	);
}
