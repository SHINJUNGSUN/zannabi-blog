// Deep Thought 마크: D 위로 기울어진 고리가 지나가고, D 안에 별이 있다.
// 고리의 뒤쪽 반은 D에 가려지고, 앞쪽 반은 D를 가르며 지나간다.
const D_OUTER = 'M33 20H50A30 30 0 0 1 50 80H33A11 11 0 0 1 22 69V31A11 11 0 0 1 33 20Z';
const D_INNER = 'M36 31H50A19 19 0 0 1 50 69H36A3 3 0 0 1 33 66V34A3 3 0 0 1 36 31Z';
const RING_BACK = 'M8 50A42 15 0 0 1 92 50';
const RING_FRONT = 'M92 50A42 15 0 0 1 8 50';
const RING = 'rotate(-35 50 50)';
const STAR = 'M50 36Q52.5 47.5 64 50Q52.5 52.5 50 64Q47.5 52.5 36 50Q47.5 47.5 50 36Z';

export default function Mark({ size = 20, className }: { size?: number; className?: string }) {
	return (
		<svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
			<defs>
				<mask id="dt-mark-d" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
					<rect width="100" height="100" fill="#fff" />
					<path d={RING_FRONT} transform={RING} fill="none" stroke="#000" strokeWidth="19" />
				</mask>
				<mask id="dt-mark-back" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
					<rect width="100" height="100" fill="#fff" />
					<path d={D_OUTER} fill="#000" stroke="#000" strokeWidth="11" />
				</mask>
			</defs>
			<g mask="url(#dt-mark-back)">
				<path d={RING_BACK} transform={RING} fill="none" stroke="#262f2e" strokeWidth="8" strokeLinecap="round" />
			</g>
			<path d={`${D_OUTER}${D_INNER}`} fill="#262f2e" fillRule="evenodd" mask="url(#dt-mark-d)" />
			<path d={RING_FRONT} transform={RING} fill="none" stroke="#262f2e" strokeWidth="8" strokeLinecap="round" />
			<path d={STAR} fill="#dfa338" />
		</svg>
	);
}
