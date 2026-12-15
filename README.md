# Deep Thought

신중선의 개인 사이트 — https://deep-thought.space

Next.js(App Router). 지금은 메뉴별 빈 화면만 있다.

## 메뉴 (예정)

| 경로 | 메뉴 | 내용 |
| --- | --- | --- |
| `/` | 홈 | 디오라마 |
| `/blog` | 블로그 | 글 (`src/content/blog/`) |
| `/portfolio` | 포트폴리오 | 출시한 서비스 |
| `/about` | 내 정보 | 이력서 |

## 개발

```powershell
npm install
npm run dev      # http://localhost:3000
npm run build
npm run lint
```

## 배포 (Vercel)

`main` 푸시 시 자동 배포. 프로젝트 Framework Preset은 Next.js여야 한다.
