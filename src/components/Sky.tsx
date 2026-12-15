'use client';

import { useEffect } from 'react';
import { applySky } from './skyTime';
import styles from './Sky.module.css';

export default function Sky() {
	useEffect(() => {
		const id = setInterval(applySky, 60_000);
		return () => clearInterval(id);
	}, []);

	return <div className={styles.sky} aria-hidden="true" />;
}
