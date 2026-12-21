import { siteImage, siteImageSize } from '@/lib/siteImage';

export const size = siteImageSize;
export const contentType = 'image/png';
export const alt = 'Deep Thought 블로그, AI Product Engineer 신중선의 테크와 일상 이야기';

export default function Image() {
	return siteImage({ label: 'BLOG', title: '테크와 일상', text: 'AI Product Engineer 신중선의 테크와 일상 이야기' });
}
