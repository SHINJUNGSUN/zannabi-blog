'use client';

import Giscus from '@giscus/react';
import styles from './blog.module.css';

// 댓글은 giscus로 GitHub Discussions에 저장한다. 글마다 slug를 제목으로 한 토론이 하나씩 생긴다.
// CATEGORY_ID는 저장소에서 Discussions를 켜고 giscus 앱을 설치한 뒤 https://giscus.app 에서 받는다. 비어 있으면 댓글을 감춘다.
const REPO = 'SHINJUNGSUN/zannabi-blog';
const REPO_ID = 'R_kgDOWR6-bw';
const CATEGORY = 'Comments';
const CATEGORY_ID = '';

export default function Comments({ slug }: { slug: string }) {
	if (!CATEGORY_ID) return null;
	return (
		<section className={styles.comments} aria-label="댓글">
			<h2>댓글</h2>
			<Giscus
				repo={REPO}
				repoId={REPO_ID}
				category={CATEGORY}
				categoryId={CATEGORY_ID}
				mapping="specific"
				term={slug}
				strict="1"
				reactionsEnabled="1"
				emitMetadata="0"
				inputPosition="top"
				theme="transparent_dark"
				lang="ko"
				loading="lazy"
			/>
		</section>
	);
}
