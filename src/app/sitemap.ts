import type { MetadataRoute } from 'next';
import { getPosts } from '@/lib/posts';

// 공개한 글과 홈·블로그 목록만 싣는다. 준비 중인 소개·포트폴리오 페이지는 내용이 생기면 넣는다.
export default function sitemap(): MetadataRoute.Sitemap {
	const site = 'https://deep-thought.space';
	const posts = getPosts({ drafts: false });
	const latest = posts[0]?.pubDate;
	return [{ url: site, lastModified: latest }, { url: `${site}/blog`, lastModified: latest }, ...posts.map((post) => ({ url: `${site}/blog/${post.slug}`, lastModified: post.pubDate }))];
}
