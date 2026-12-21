import { siteImage, siteImageSize } from '@/lib/siteImage';

export const size = siteImageSize;
export const contentType = 'image/png';
export const alt = 'Deep Thought, AI Product Engineer 신중선의 개인 사이트';

export default function Image() {
	return siteImage({ label: 'AI Product Engineer', title: 'SHIN JUNGSUN', text: '삶, 우주, 그리고 코드에 대한 답을 찾습니다' });
}
