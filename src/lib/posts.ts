import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';

export type PostMeta = {
	slug: string;
	title: string;
	description: string;
	pubDate: string;
	category?: string;
	draft: boolean;
	minutes: number;
};

export type Post = PostMeta & { html: string };

const DIR = path.join(process.cwd(), 'src/content/blog');
// 개발 서버에서는 draft 글도 보여 줘서 쓰는 중인 글을 확인할 수 있게 한다.
const SHOW_DRAFTS = process.env.NODE_ENV === 'development';

// 글 앞머리(--- 사이의 key: 'value')와 본문을 나눈다.
function split(text: string) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
	const data: Record<string, string> = {};
	for (const line of (match?.[1] ?? '').split(/\r?\n/)) {
		const m = /^(\w+):\s*['"]?(.*?)['"]?\s*$/.exec(line);
		if (m) data[m[1]] = m[2];
	}
	return { data, body: match ? text.slice(match[0].length) : text };
}

function read(name: string) {
	const { data, body } = split(readFileSync(path.join(DIR, name), 'utf8'));
	const meta: PostMeta = {
		slug: name.replace(/\.md$/, ''),
		title: data.title ?? name,
		description: data.description ?? '',
		pubDate: data.pubDate ?? '',
		category: data.category,
		draft: data.draft === 'true',
		// 한글 기준 1분에 500자 정도로 잡는다.
		minutes: Math.max(1, Math.round(body.replace(/\s+/g, '').length / 500)),
	};
	return { meta, body };
}

function files() {
	try {
		return readdirSync(DIR).filter((name) => name.endsWith('.md'));
	} catch {
		return [];
	}
}

// 목록에 올릴 글. drafts를 주면 배포에서도 draft를 포함한다(정적 경로 생성용).
export function getPosts({ drafts = SHOW_DRAFTS } = {}): PostMeta[] {
	return files()
		.map((name) => read(name).meta)
		.filter((post) => drafts || !post.draft)
		.sort((a, b) => b.pubDate.localeCompare(a.pubDate));
}

export function getPost(slug: string): Post | null {
	const name = `${slug}.md`;
	if (!files().includes(name)) return null;
	const { meta, body } = read(name);
	if (meta.draft && !SHOW_DRAFTS) return null;
	return { ...meta, html: marked.parse(body, { async: false }) };
}
