import { getPosts } from '@/lib/posts';

// 블로그 글 RSS 피드. 공개한 글만 싣고, 예약 글은 공개일이 지난 뒤 빌드부터 들어간다.
const SITE = 'https://deep-thought.space';

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rfc822 = (date: string) => new Date(`${date}T09:00:00+09:00`).toUTCString();

export function GET() {
	const posts = getPosts({ drafts: false });
	const items = posts
		.map((post) => {
			const url = `${SITE}/blog/${post.slug}`;
			return `<item>
<title>${escape(post.title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<description>${escape(post.description)}</description>
<pubDate>${rfc822(post.pubDate)}</pubDate>
<category>${escape(post.subcategory || post.category)}</category>
</item>`;
		})
		.join('\n');
	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Deep Thought</title>
<link>${SITE}/blog</link>
<description>AI Product Engineer 신중선의 테크와 일상 이야기</description>
<language>ko</language>
<atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml"/>
${posts[0] ? `<lastBuildDate>${rfc822(posts[0].pubDate)}</lastBuildDate>\n` : ''}${items}
</channel>
</rss>`;
	return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
