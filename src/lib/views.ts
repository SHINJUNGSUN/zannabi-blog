import { createHash } from 'node:crypto';
import { Redis } from '@upstash/redis';

// 조회수는 Upstash Redis에 글마다 views:<slug>로 센다. 저장소를 연결하지 않은 환경(로컬 등)에서는 null이라 조회수를 감춘다.
// Vercel의 Upstash 연결은 KV_REST_API_*를, Upstash에서 직접 만든 키는 UPSTASH_REDIS_REST_*를 준다.
const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
export const redis = url && token ? new Redis({ url, token }) : null;

const key = (slug: string) => `views:${slug}`;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless/i;

export async function countView(slug: string, ip: string, agent: string) {
	if (!redis) return null;
	if (BOT.test(agent)) return (await redis.get<number>(key(slug))) ?? 0;
	// 같은 사람이 새로고침할 때마다 늘지 않게 24시간에 한 번만 센다. IP 원본은 남기지 않고 해시만 키로 쓴다.
	const visitor = createHash('sha256').update(`${ip}|${agent}`).digest('hex').slice(0, 24);
	const first = await redis.set(`seen:${slug}:${visitor}`, 1, { nx: true, ex: 60 * 60 * 24 });
	return first ? redis.incr(key(slug)) : ((await redis.get<number>(key(slug))) ?? 0);
}

export async function allViews(slugs: string[]): Promise<Record<string, number> | null> {
	if (!redis) return null;
	if (!slugs.length) return {};
	const values = await redis.mget<(number | null)[]>(...slugs.map(key));
	return Object.fromEntries(slugs.map((slug, i) => [slug, values[i] ?? 0]));
}
