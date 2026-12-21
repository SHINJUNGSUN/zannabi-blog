import { siteImage, siteImageSize } from '@/lib/siteImage';

export const size = siteImageSize;
export const contentType = 'image/png';
export const alt = 'Deep Thought, 백엔드 개발자 신중선의 개인 사이트';

export default function Image() {
	return siteImage({ label: 'AI Product Engineer', title: 'SHIN JUNGSUN', text: '답보다 질문을 오래 붙잡고, 직접 돌려 보며 생각합니다' });
}
