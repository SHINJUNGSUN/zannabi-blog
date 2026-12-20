import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type PostMeta = {
	slug: string;
	title: string;
	description: string;
	pubDate: string;
	category?: string;
};

const DIR = path.join(process.cwd(), 'src/content/blog');

// 글 앞머리(--- 사이의 key: 'value')만 읽는다.
function frontmatter(text: string) {
	const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
	const data: Record<string, string> = {};
	for (const line of block.split(/\r?\n/)) {
		const m = /^(\w+):\s*['"]?(.*?)['"]?\s*$/.exec(line);
		if (m) data[m[1]] = m[2];
	}
	return data;
}

export function getPosts(): PostMeta[] {
	return (
		readdirSync(DIR)
			.filter((name) => name.endsWith('.md'))
			.map((name) => ({
				name,
				data: frontmatter(readFileSync(path.join(DIR, name), 'utf8')),
			}))
			// draft: true 인 글은 목록에 올리지 않는다.
			.filter(({ data }) => data.draft !== 'true')
			.map(({ name, data }) => ({
				slug: name.replace(/\.md$/, ''),
				title: data.title ?? name,
				description: data.description ?? '',
				pubDate: data.pubDate ?? '',
				category: data.category,
			}))
			.sort((a, b) => b.pubDate.localeCompare(a.pubDate))
	);
}
