import { createHash } from 'node:crypto';
import { Redis } from '@upstash/redis';

// 조회수와 방문자 수는 Upstash Redis에 센다. 저장소를 연결하지 않은 환경(로컬 등)에서는 null이라 숫자를 감춘다.
// Vercel의 Upstash 연결은 KV_REST_API_*를, Upstash에서 직접 만든 키는 UPSTASH_REDIS_REST_*를 준다.
let client: Redis | null | undefined;
function redis() {
	if (client === undefined) {
		const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
		const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
		client = url && token ? new Redis({ url, token }) : null;
	}
	return client;
}

const key = (slug: string) => `views:${slug}`;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless/i;
const DAY = 60 * 60 * 24;

// IP 원본은 남기지 않고 브라우저 정보와 섞은 해시만 키로 쓴다.
const visitorId = (ip: string, agent: string) => createHash('sha256').update(`${ip}|${agent}`).digest('hex').slice(0, 24);

export async function countView(slug: string, ip: string, agent: string) {
	const db = redis();
	if (!db) return null;
	if (BOT.test(agent)) return (await db.get<number>(key(slug))) ?? 0;
	// 같은 사람이 새로고침할 때마다 늘지 않게 24시간에 한 번만 센다.
	const first = await db.set(`seen:${slug}:${visitorId(ip, agent)}`, 1, { nx: true, ex: DAY });
	return first ? db.incr(key(slug)) : ((await db.get<number>(key(slug))) ?? 0);
}

export async function allViews(slugs: string[]): Promise<Record<string, number> | null> {
	const db = redis();
	if (!db) return null;
	if (!slugs.length) return {};
	const values = await db.mget<(number | null)[]>(...slugs.map(key));
	return Object.fromEntries(slugs.map((slug, i) => [slug, values[i] ?? 0]));
}

// 방문자는 한국 시간 기준 하루에 한 번씩 센다. visitors:<날짜>는 그날 방문자, visitors:total은 누적이다.
const today = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

export async function countVisit(ip: string, agent: string) {
	const db = redis();
	if (!db) return null;
	const date = today();
	if (!BOT.test(agent)) {
		const first = await db.set(`visit:${date}:${visitorId(ip, agent)}`, 1, { nx: true, ex: 2 * DAY });
		if (first) {
			await db.incr(`visitors:${date}`);
			await db.incr('visitors:total');
		}
	}
	return visitors(date);
}

export async function visitors(date = today()) {
	const db = redis();
	if (!db) return null;
	const [day, total] = await db.mget<(number | null)[]>(`visitors:${date}`, 'visitors:total');
	return { today: day ?? 0, total: total ?? 0 };
}
