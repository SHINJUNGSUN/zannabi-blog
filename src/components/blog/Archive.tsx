'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { PostMeta } from '@/lib/posts';
import Icon, { type IconName } from './Icon';
import { Meta, Tags } from './PostInfo';
import { useMarker } from './useMarker';
import styles from './blog.module.css';

export type ListPost = PostMeta & { text: string };
type Order = 'new' | 'old';
type State = { category: string; sub: string; tag: string; q: string; order: Order; page: number };

const ALL = '전체';
const TABS: { name: string; icon: IconName }[] = [
	{ name: ALL, icon: 'all' },
	{ name: '테크', icon: 'code' },
	{ name: '일상', icon: 'cup' },
];
const PAGE_SIZE = 6;
const TAGS_SHOWN = 9;
const MOBILE = '(max-width: 960px)';
// 글에서 목록으로 돌아갈 때 앞서 고른 조건을 되살리려고 저장해 둔다.
export const QUERY_KEY = 'blog.query';

function parse(search: string, posts: ListPost[]): State {
	const p = new URLSearchParams(search);
	const category = TABS.some((t) => t.name === p.get('category')) ? p.get('category')! : ALL;
	const sub = posts.find((post) => post.category === category && post.subcategory === p.get('sub'))?.subcategory ?? '';
	const tag = posts.some((post) => post.tags.includes(p.get('tag') ?? '')) ? p.get('tag')! : '';
	return { category, sub, tag, q: (p.get('q') ?? '').slice(0, 100), order: p.get('order') === 'old' ? 'old' : 'new', page: Math.max(1, Number.parseInt(p.get('page') ?? '', 10) || 1) };
}

function query(s: State, page = s.page) {
	const p = new URLSearchParams();
	if (s.category !== ALL) p.set('category', s.category);
	if (s.sub) p.set('sub', s.sub);
	if (s.tag) p.set('tag', s.tag);
	if (s.q.trim()) p.set('q', s.q.trim());
	if (s.order !== 'new') p.set('order', s.order);
	if (page > 1) p.set('page', String(page));
	const text = p.toString();
	return text ? `?${text}` : '';
}

// 주소의 검색 조건(?category=…&tag=…)을 읽는 쪽. 정적 생성 때는 Suspense 대체 화면으로 Archive만 그려진다.
export function LiveArchive({ posts }: { posts: ListPost[] }) {
	return <Archive posts={posts} search={useSearchParams().toString()} />;
}

export default function Archive({ posts, search = '' }: { posts: ListPost[]; search?: string }) {
	const [state, setState] = useState<State>(() => parse(search, posts));
	const [expanded, setExpanded] = useState(false);
	const [mobile, setMobile] = useState(false);
	const written = useRef(search);
	const input = useRef<HTMLInputElement>(null);
	const controls = useRef<HTMLDivElement>(null);

	// 다른 페이지의 분류·태그 링크로 들어오는 등 주소가 바뀌면 조건을 다시 읽는다.
	useEffect(() => {
		if (search === written.current) return;
		written.current = search;
		setState(parse(search, posts));
	}, [search, posts]);

	useEffect(() => {
		const media = matchMedia(MOBILE);
		const sync = () => {
			setMobile(media.matches);
			setExpanded(false);
		};
		sync();
		media.addEventListener('change', sync);
		return () => media.removeEventListener('change', sync);
	}, []);

	// 링크로 들어온 경우도 포함해 지금 조건을 저장해 둔다.
	useEffect(() => {
		try {
			sessionStorage.setItem(QUERY_KEY, query(state));
		} catch {}
	}, [state]);

	// / 키로 검색창에 들어간다.
	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input,select,textarea,button,[contenteditable]')) return;
			e.preventDefault();
			input.current?.focus();
		};
		document.addEventListener('keydown', onKey);
		return () => document.removeEventListener('keydown', onKey);
	}, []);

	const update = (next: Partial<State>, scroll = false) => {
		const s = { ...state, page: 1, ...next };
		setState(s);
		const q = query(s);
		written.current = q.slice(1);
		window.history.replaceState(null, '', `/blog${q}`);
		const box = controls.current;
		if (scroll && box) {
			box.focus({ preventScroll: true });
			if (box.getBoundingClientRect().top < 70) window.scrollTo({ top: window.scrollY + box.getBoundingClientRect().top - 90 });
		}
	};

	const terms = state.q
		.trim()
		.toLowerCase()
		.normalize()
		.split(/\s+/)
		.filter(Boolean)
		.map((t) => t.replace(/^#/, ''));
	const base = posts.filter(
		(p) => (!state.tag || p.tags.includes(state.tag)) && terms.every((t) => `${p.title} ${p.description} ${p.tags.join(' ')} ${p.subcategory} ${p.text}`.toLowerCase().includes(t)),
	);
	const branch = base.filter((p) => state.category === ALL || p.category === state.category);
	const list = branch.filter((p) => !state.sub || p.subcategory === state.sub);
	if (state.order === 'old') list.reverse();
	const pageCount = Math.ceil(list.length / PAGE_SIZE);
	const page = Math.min(state.page, pageCount || 1);
	const shown = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
	const subs = state.category === ALL ? [] : ['', ...new Set(posts.filter((p) => p.category === state.category).map((p) => p.subcategory))];

	// 태그는 지금 고른 분류 안에서 많이 쓴 순서로 보여 준다.
	const counts = new Map<string, number>();
	for (const p of posts.filter((p) => (state.category === ALL || p.category === state.category) && (!state.sub || p.subcategory === state.sub)))
		for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
	const cloud = [...counts].sort((a, b) => b[1] - a[1]);
	const limit = mobile ? 0 : TAGS_SHOWN;
	const visibleTags = expanded ? cloud : cloud.filter(([t], i) => i < limit || t === state.tag);
	const canExpand = cloud.length > limit;

	const [tabs, tabMark] = useMarker<HTMLDivElement>(state.category, 'underline');
	const [subnav, subMark] = useMarker<HTMLDivElement>(`${state.category}/${state.sub}`, 'pill');

	// 글 안의 분류·태그 링크와 페이지 번호는 새로 이동하지 않고 이 자리에서 목록을 거른다.
	const onClick = (e: MouseEvent) => {
		const el = (e.target as HTMLElement).closest<HTMLElement>('a[data-tag],a[data-category],a[data-page]');
		if (!el || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();
		const inEntry = !!el.closest('article');
		if (el.dataset.page) return update({ page: Number(el.dataset.page) }, true);
		if (el.dataset.category) return update({ category: el.dataset.category, sub: el.dataset.sub ?? '' }, inEntry);
		if (el.dataset.tag) {
			if (mobile) setExpanded(false);
			update({ tag: state.tag === el.dataset.tag ? '' : el.dataset.tag }, inEntry || mobile);
		}
	};

	const clear = () => update({ category: ALL, sub: '', tag: '', q: '' }, true);
	const toggle = (
		<button type="button" className={styles.expand} aria-controls="blog-tags" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} hidden={!canExpand}>
			<span>{expanded ? '접기' : mobile ? '태그 보기' : '전체 보기'}</span>
			<Icon name="down" />
		</button>
	);

	return (
		<div className={styles.archive} onClick={onClick}>
			<div className={styles.intro}>
				<h1>블로그</h1>
				<form
					className={styles.search}
					role="search"
					onSubmit={(e) => {
						e.preventDefault();
						input.current?.blur();
					}}
				>
					<Icon name="search" />
					<input ref={input} type="search" placeholder="글 찾기" aria-label="블로그 글 검색" maxLength={100} autoComplete="off" value={state.q} onChange={(e) => update({ q: e.target.value })} />
					{state.q ? (
						<button
							type="button"
							aria-label="검색어 지우기"
							onClick={() => {
								update({ q: '' });
								input.current?.focus();
							}}
						>
							<Icon name="close" />
						</button>
					) : (
						<kbd>/</kbd>
					)}
				</form>
			</div>

			<div className={styles.columns}>
				<div className={styles.controls} ref={controls} tabIndex={-1}>
					<div className={styles.tabs} ref={tabs} role="group" aria-label="분류">
						{TABS.map((t) => (
							<button key={t.name} type="button" aria-pressed={state.category === t.name} onClick={() => update({ category: t.name, sub: '' })}>
								<Icon name={t.icon} />
								{t.name}
								<small>{t.name === ALL ? base.length : base.filter((p) => p.category === t.name).length}</small>
							</button>
						))}
						<i className={styles.marker} ref={tabMark} hidden aria-hidden="true" />
					</div>
					{mobile && toggle}
					<label className={styles.sort}>
						<Icon name="sort" />
						<select aria-label="글 정렬" value={state.order} onChange={(e) => update({ order: e.target.value as Order })}>
							<option value="new">최신순</option>
							<option value="old">오래된순</option>
						</select>
						<Icon name="down" />
					</label>
				</div>

				<aside className={styles.side} aria-label="태그 탐색">
					{cloud.length > 0 && (
						<section className={`${styles.panel} ${styles.topics}`}>
							<div className={styles.panelTitle}>
								<h2>
									<Icon name="tag" />
									태그
								</h2>
								{!mobile && toggle}
							</div>
							<div className={styles.cloud} id="blog-tags" hidden={mobile && !expanded}>
								{visibleTags.map(([t, n]) => (
									<a key={t} href={`/blog?tag=${encodeURIComponent(t)}`} data-tag={t} aria-current={t === state.tag}>
										<span>#</span>
										{t}
										<small>{n}</small>
									</a>
								))}
							</div>
						</section>
					)}
				</aside>

				<section className={styles.results} aria-label="글 목록">
					{subs.length > 0 && (
						<div className={styles.subnav} ref={subnav} role="group" aria-label={`${state.category} 하위 분류`}>
							{subs.map((name) => (
								<button key={name || 'all'} type="button" aria-pressed={state.sub === name} onClick={() => update({ sub: name })}>
									{name || `${state.category} 전체`}
									<small>{branch.filter((p) => !name || p.subcategory === name).length}</small>
								</button>
							))}
							<i className={styles.marker} ref={subMark} hidden aria-hidden="true" />
						</div>
					)}

					{(state.tag || terms.length > 0) && (
						<div className={styles.filters}>
							<span role="status">
								{terms.length ? '검색 결과' : '태그로 찾은 글'} {list.length}편
							</span>
							{state.tag && (
								<button type="button" className={styles.removeTag} aria-label={`${state.tag} 태그 해제`} onClick={() => update({ tag: '' })}>
									<span>#{state.tag}</span>
									<Icon name="close" />
								</button>
							)}
							<button type="button" className={styles.clear} onClick={clear}>
								<Icon name="reset" />
								초기화
							</button>
						</div>
					)}

					{shown.map((p, i) => (
						<article key={p.slug} id={`post-${p.slug}`} className={styles.entry}>
							<div className={styles.thumb}>{p.image ? <Image src={p.image} alt="" fill sizes="(max-width: 650px) 30vw, 260px" priority={i < 2} /> : <Icon name="doc" />}</div>
							<div className={styles.summary}>
								<Meta post={p} />
								<h2>
									<Link className={styles.permalink} href={`/blog/${p.slug}`}>
										{p.title}
									</Link>
								</h2>
								<p>{p.description}</p>
								<Tags tags={p.tags} />
							</div>
						</article>
					))}

					{list.length === 0 &&
						(posts.length === 0 ? (
							<div className={styles.empty}>
								<Icon name="doc" />
								<h2>아직 쓴 글이 없어요</h2>
								<p>첫 글을 준비하고 있어요. 곧 이곳에 올라와요.</p>
							</div>
						) : (
							<div className={styles.empty}>
								<Icon name="search" />
								<h2>일치하는 글이 없어요</h2>
								<p>검색어를 줄이거나 선택한 태그를 지워 보세요.</p>
								<button type="button" onClick={clear}>
									전체 글 보기 <Icon name="right" />
								</button>
							</div>
						))}

					{pageCount > 1 && (
						<nav className={styles.pages} aria-label="목록 페이지">
							{page > 1 && (
								<a href={`/blog${query(state, page - 1)}`} data-page={page - 1} aria-label="이전 페이지">
									이전
								</a>
							)}
							{Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
								<a key={n} href={`/blog${query(state, n)}`} data-page={n} aria-label={`${n}페이지`} aria-current={n === page ? 'page' : undefined}>
									{n}
								</a>
							))}
							{page < pageCount && (
								<a href={`/blog${query(state, page + 1)}`} data-page={page + 1} aria-label="다음 페이지">
									다음
								</a>
							)}
						</nav>
					)}
				</section>
			</div>
		</div>
	);
}
