# Deep Thought

Astro로 만든 개인 블로그 — https://deep-thought.space

## 개발

```powershell
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ 생성
```

## 글 쓰기

`src/content/blog/<slug>.md` 파일을 추가한다.

```md
---
title: '제목'
description: '요약'
pubDate: '2026-12-14'
heroImage: '../../assets/cover.jpg' # 선택
---

본문
```

## 배포 (Vercel)

1. GitHub 레포에 푸시
2. Vercel에서 레포 Import → Framework Preset: Astro (자동 감지)
3. 이후 `main` 푸시 시 자동 배포
4. Vercel 프로젝트 Settings → Domains에 `deep-thought.space` 연결
