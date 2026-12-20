'use client';

import { useEffect, useRef } from 'react';
import styles from './Diorama.module.css';

// 잠실 모형은 #world 캔버스를 찾아 스스로 실행되는 스크립트라 전용 페이지에서 띄운다.
const SCENE_URL = '/jamsil/index.html';

export default function Diorama() {
	const frameRef = useRef<HTMLIFrameElement>(null);

	// 다른 메뉴로 가면 페이지를 비워 3D가 뒤에서 계속 돌지 않게 한다.
	useEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		frame.src = SCENE_URL;
		return () => {
			frame.src = 'about:blank';
		};
	}, []);

	// 모형 페이지에 숨겨 둔 원래 조작 버튼을 대신 눌러 준다.
	const press = (label: string) => {
		const doc = frameRef.current?.contentDocument;
		doc?.querySelector<HTMLButtonElement>(`.j-view button[aria-label="${label}"]`)?.click();
	};

	return (
		<>
			<iframe ref={frameRef} className={styles.stage} title="잠실 3D 디오라마" />
			<div className={styles.tools} role="group" aria-label="디오라마 보기 조절">
				<button type="button" onClick={() => press('축소')} aria-label="축소">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 12h12" />
					</svg>
				</button>
				<button type="button" onClick={() => press('확대')} aria-label="확대">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 12h12M12 6v12" />
					</svg>
				</button>
				<button type="button" onClick={() => press('처음 구도')} aria-label="처음 구도로">
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6" />
						<circle cx="12" cy="12" r="3" />
					</svg>
				</button>
			</div>
		</>
	);
}
