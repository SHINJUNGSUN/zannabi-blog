import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Marked, Renderer, type Tokens } from 'marked';
import { highlight } from './highlight';

export const CATEGORIES = ['테크', '일상'] as const;
export type Category = (typeof CATEGORIES)[number];

export type PostMeta = {
	slug: string;
	title: string;
	description: string;
	pubDate: string;
	category: Category;
	subcategory: string;
	tags: string[];
	// 표지는 공개 글에 필수다. 초안만 비어 있을 수 있다.
	image?: string;
	alt: string;
	// 표지 위에 얹는 글자. 작은 라벨(coverLabel)과 큰 제목(coverTitle). 없으면 그림만 보인다.
	coverLabel?: string;
	coverTitle?: string;
	draft: boolean;
	// 이 날짜(한국 시각 0시)가 지난 뒤 빌드부터 공개된다. 그 전에는 초안처럼 숨는다.
	publishAt?: string;
	minutes: number;
};

export type Heading = { id: string; text: string };
export type Post = PostMeta & { html: string; toc: Heading[] };

const DIR = path.join(process.cwd(), 'src/content/blog');
// 개발 서버에서는 draft 글도 보여 줘서 쓰는 중인 글을 확인할 수 있게 한다.
const SHOW_DRAFTS = process.env.NODE_ENV === 'development';
const BUILD_TIME = Number(process.env.BUILD_TIME) || 0;

// 글 앞머리(--- 사이의 key: value)와 본문을 나눈다. 값은 'text' 또는 ['a', 'b'] 꼴이다.
function split(text: string) {
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
	const data: Record<string, string | string[]> = {};
	const unquote = (v: string) => v.trim().replace(/^(['"])(.*)\1$/, '$2');
	for (const line of (match?.[1] ?? '').split(/\r?\n/)) {
		const m = /^(\w+):\s*(.*?)\s*$/.exec(line);
		if (!m) continue;
		const value = m[2];
		data[m[1]] = value.startsWith('[') && value.endsWith(']') ? value.slice(1, -1).split(',').map(unquote).filter(Boolean) : unquote(value);
	}
	return { data, body: match ? text.slice(match[0].length) : text };
}

const str = (v: string | string[] | undefined) => (typeof v === 'string' ? v : '');

function read(name: string) {
	const { data, body } = split(readFileSync(path.join(DIR, name), 'utf8'));
	const slug = name.replace(/\.md$/, '');
	const image = str(data.image);
	const publishAt = str(data.publishAt) || undefined;
	const meta: PostMeta = {
		slug,
		title: str(data.title) || slug,
		description: str(data.description),
		pubDate: str(data.pubDate),
		category: str(data.category) as Category,
		subcategory: str(data.subcategory),
		tags: Array.isArray(data.tags) ? data.tags : [],
		// 상대 경로는 public/posts/<slug>/ 아래 파일로 본다.
		image: image ? (image.startsWith('/') ? image : `/posts/${slug}/${image}`) : undefined,
		alt: str(data.alt),
		coverLabel: str(data.coverLabel) || undefined,
		coverTitle: str(data.coverTitle) || undefined,
		draft: str(data.draft) === 'true' || (!!publishAt && Date.parse(`${publishAt}T00:00:00+09:00`) > BUILD_TIME),
		publishAt,
		// 한글 기준 1분에 500자 정도로 잡는다.
		minutes: Math.max(1, Math.round(body.replace(/\s+/g, '').length / 500)),
	};
	// 예약 글은 공개 전에도 검사해서, 공개되는 날 빌드가 깨지지 않게 한다.
	if (str(data.draft) !== 'true') check(name, meta);
	return { meta, body };
}

// 공개 글에 빠진 값이 있으면 빌드를 멈춰서 바로 알 수 있게 한다.
function check(name: string, meta: PostMeta) {
	const missing: string[] = (['title', 'description', 'pubDate', 'subcategory', 'alt'] as const).filter((key) => !meta[key]);
	if (!CATEGORIES.includes(meta.category)) missing.push('category(테크·일상)');
	if (!meta.image) missing.push('image');
	if (meta.publishAt && Number.isNaN(Date.parse(`${meta.publishAt}T00:00:00+09:00`))) missing.push('publishAt(YYYY-MM-DD)');
	if (missing.length) throw new Error(`src/content/blog/${name}: 앞머리에 ${missing.join(', ')} 값이 필요합니다.`);
	if (!existsSync(path.join(process.cwd(), 'public', meta.image!))) throw new Error(`src/content/blog/${name}: 표지 파일 public${meta.image} 이 없습니다.`);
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

// 목록 검색에 쓰는 본문 글자. 마크다운 기호와 코드 블록은 뺀다.
export function getSearchText(slug: string) {
	return read(`${slug}.md`)
		.body.replace(/```[\s\S]*?```/g, ' ')
		.replace(/[#>*_`|[\]()!-]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
}

const LABELS: Record<string, string> = {
	java: 'Java',
	kotlin: 'Kotlin',
	kt: 'Kotlin',
	ts: 'TypeScript',
	typescript: 'TypeScript',
	tsx: 'TSX',
	js: 'JavaScript',
	javascript: 'JavaScript',
	rust: 'Rust',
	rs: 'Rust',
	bash: 'Shell',
	sh: 'Shell',
	shell: 'Shell',
	json: 'JSON',
	yaml: 'YAML',
	yml: 'YAML',
	sql: 'SQL',
	xml: 'XML',
	html: 'HTML',
	css: 'CSS',
	diff: 'Diff',
	text: 'Text',
};

const COPY =
	'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h9"/></svg><svg class="check" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function render(body: string) {
	const toc: Heading[] = [];
	const used = new Set<string>();
	const marked = new Marked({
		renderer: {
			heading({ tokens, depth, text }: Tokens.Heading) {
				const inner = this.parser.parseInline(tokens);
				if (depth !== 2) return `<h${depth}>${inner}</h${depth}>\n`;
				// ## 제목은 목차에 올리고, 한글 그대로 주소 조각(#)으로 쓴다.
				const plain = text.replace(/[`*_]/g, '').trim();
				const base =
					plain
						.toLowerCase()
						.replace(/[^\p{L}\p{N}]+/gu, '-')
						.replace(/^-|-$/g, '') || 'section';
				let id = base;
				for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
				used.add(id);
				toc.push({ id, text: plain });
				return `<h2 id="${id}" tabindex="-1">${inner}</h2>\n`;
			},
			code({ text, lang }: Tokens.Code) {
				const name = (lang ?? '').split(/\s/)[0].toLowerCase();
				const label = LABELS[name] ?? (name ? name[0].toUpperCase() + name.slice(1) : 'Code');
				return `<div class="snippet"><div class="snippet-bar"><span>${escape(label)}</span><button type="button" class="copy" aria-label="코드 복사">${COPY}<span>복사</span></button></div>${highlight(text, name)}</div>\n`;
			},
			table(token: Tokens.Table) {
				// 넓은 표는 감싼 상자 안에서 가로로 스크롤한다.
				return `<div class="table">${Renderer.prototype.table.call(this, token)}</div>\n`;
			},
		},
	});
	const html = marked.parse(body, { async: false });
	return { html, toc };
}

// shiki가 하이라이트하며 시계(Date.now)를 읽어서, 빌드 때 한 번 그린 결과를 캐시해 둔다. 본문이 바뀌면 키도 바뀐다.
async function renderCached(body: string) {
	'use cache';
	return render(body);
}

export async function getPost(slug: string): Promise<Post | null> {
	const name = `${slug}.md`;
	if (!files().includes(name)) return null;
	const { meta, body } = read(name);
	if (meta.draft && !SHOW_DRAFTS) return null;
	return { ...meta, ...(await renderCached(body)) };
}
