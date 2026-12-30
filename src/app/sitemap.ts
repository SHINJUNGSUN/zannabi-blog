import type { MetadataRoute } from 'next';
import { getPosts } from '@/lib/posts';

// 공개한 글과 홈·블로그 목록만 싣는다. 준비 중인 소개·포트폴리오 페이지는 내용이 생기면 넣는다.
// 수정일은 글에 적는 날짜(pubDate)가 아니라 실제 공개일로 알린다.
export default function sitemap(): MetadataRoute.Sitemap {
	const site = 'https://deep-thought.space';
	const posts = getPosts({ drafts: false });
	const latest =
		posts
			.map((post) => post.publishAt ?? '')
			.sort()
			.at(-1) || undefined;
	return [{ url: site, lastModified: latest }, { url: `${site}/blog`, lastModified: latest }, ...posts.map((post) => ({ url: `${site}/blog/${post.slug}`, lastModified: post.publishAt }))];
}
