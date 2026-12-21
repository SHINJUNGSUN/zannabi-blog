import { siteImage, siteImageSize } from '@/lib/siteImage';

export const size = siteImageSize;
export const contentType = 'image/png';
export const alt = 'Deep Thought, 백엔드 개발자 신중선의 개인 사이트';

export default function Image() {
	return siteImage({ label: 'BACKEND DEVELOPER', title: 'SHIN JUNGSUN', text: '백엔드 개발자 신중선의 개인 사이트' });
}
