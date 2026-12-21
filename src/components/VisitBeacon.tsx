'use client';

import { useEffect } from 'react';
import { loadVisit } from './blog/counts';

// 어느 페이지로 들어오든 방문자를 센다. 화면에는 아무것도 그리지 않는다.
export default function VisitBeacon() {
	useEffect(() => {
		loadVisit();
	}, []);
	return null;
}
