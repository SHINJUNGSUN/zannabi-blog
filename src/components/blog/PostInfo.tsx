import Link from 'next/link';
import { formatDate } from '@/lib/format';
import type { PostMeta } from '@/lib/posts';
import Icon from './Icon';
import type { Stats } from './counts';
import ViewCount, { Counts } from './ViewCount';
import styles from './blog.module.css';

export const listHref = (params: Record<string, string>) => `/blog?${new URLSearchParams(params)}`;

// 분류 경로(테크 › 백엔드), 날짜, 읽는 시간, 조회수, 댓글·좋아요 수. 글 페이지에서는 열 때 조회수를 올린다. 분류를 누르면 목록이 그 분류로 걸러진다.
export function Meta({ post, author = false, views, stat }: { post: PostMeta; author?: boolean; views?: number | null; stat?: NonNullable<Stats>[string] }) {
	return (
		<div className={styles.meta}>
			<div className={styles.path} data-kind={post.category === '일상' ? 'cup' : 'code'}>
				<Link className={styles.category} href={listHref({ category: post.category })} data-category={post.category} data-sub="">
					<Icon name={post.category === '일상' ? 'cup' : 'code'} />
					{post.category}
				</Link>
				<Icon name="right" />
				<Link className={styles.category} href={listHref({ category: post.category, sub: post.subcategory })} data-category={post.category} data-sub={post.subcategory}>
					{post.subcategory}
				</Link>
			</div>
			{post.draft && <b className={styles.draft}>초안</b>}
			{author && <span>SHIN JUNGSUN</span>}
			<time dateTime={post.pubDate}>{formatDate(post.pubDate)}</time>
			<span>
				<Icon name="clock" />
				{post.minutes}분
			</span>
			{author && !post.draft ? <ViewCount slug={post.slug} /> : <Counts views={views} comments={stat?.comments} likes={stat?.likes} />}
		</div>
	);
}

export function Tags({ tags, className }: { tags: string[]; className?: string }) {
	if (!tags.length) return null;
	return (
		<div className={`${styles.tags} ${className ?? ''}`}>
			{tags.map((tag) => (
				<Link key={tag} className={styles.topic} href={listHref({ tag })} data-tag={tag}>
					<span>#</span>
					{tag}
				</Link>
			))}
		</div>
	);
}
