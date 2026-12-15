'use client';

import { useEffect, useState } from 'react';
import styles from './StatusPill.module.css';

type Weather = { temp: number; code: number; isDay: boolean };
type Kind = 'clear' | 'partly' | 'cloud' | 'rain' | 'snow';

const WEATHER_URL =
	'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.978&current=temperature_2m,weather_code,is_day&timezone=Asia%2FSeoul';

const seoulTime = new Intl.DateTimeFormat('en-GB', {
	timeZone: 'Asia/Seoul',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
});

function kindOf(code: number): Kind {
	if (code <= 1) return 'clear';
	if (code === 2) return 'partly';
	if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
	if (code >= 51) return 'rain';
	return 'cloud';
}

function WeatherIcon({ kind, isDay }: { kind: Kind; isDay: boolean }) {
	const orb = isDay ? (
		<g>
			<circle cx="8" cy="8" r="3.2" />
			<path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
		</g>
	) : (
		<path d="M10.5 2.5a5.5 5.5 0 1 0 3 9.6A6 6 0 0 1 10.5 2.5Z" />
	);
	const cloud = <path d="M7.5 19.5h10a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7.5 19.5Z" />;

	return (
		<svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true">
			{kind === 'clear' && <g transform="translate(4 4)">{orb}</g>}
			{kind === 'partly' && (
				<>
					{orb}
					<g className={styles.cloud}>{cloud}</g>
				</>
			)}
			{kind !== 'clear' && kind !== 'partly' && <g transform="translate(0 -4)">{cloud}</g>}
			{kind === 'rain' && <path d="M9 19l-1 2.5M13 19l-1 2.5M17 19l-1 2.5" />}
			{kind === 'snow' && <path d="M9 20h.01M13 21.5h.01M17 20h.01" strokeWidth="2.4" />}
		</svg>
	);
}

export default function StatusPill() {
	const [time, setTime] = useState('--:--');
	const [weather, setWeather] = useState<Weather | null>(null);

	useEffect(() => {
		const tick = () => setTime(seoulTime.format(new Date()));
		tick();
		const id = setInterval(tick, 10_000);
		return () => clearInterval(id);
	}, []);

	useEffect(() => {
		const load = () =>
			fetch(WEATHER_URL)
				.then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
				.then(({ current }) =>
					setWeather({ temp: Math.round(current.temperature_2m), code: current.weather_code, isDay: current.is_day === 1 }),
				)
				.catch(() => {});
		load();
		const id = setInterval(load, 15 * 60_000);
		return () => clearInterval(id);
	}, []);

	return (
		<div className={styles.pill} aria-label="서울의 현재 날씨와 시각">
			{weather && <WeatherIcon kind={kindOf(weather.code)} isDay={weather.isDay} />}
			<span>{weather ? `${weather.temp}°C` : '--°C'}</span>
			<span>SEOUL</span>
			<span className={styles.time}>{time}</span>
			<span className={styles.live}>
				<i className={styles.dot} />
				LIVE
			</span>
		</div>
	);
}
