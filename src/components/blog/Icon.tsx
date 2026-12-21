const PATHS = {
	search: (
		<>
			<circle cx="10.5" cy="10.5" r="6.75" />
			<path d="m16 16 5 5" />
		</>
	),
	tag: (
		<>
			<path d="M3 4.5C3 3.7 3.7 3 4.5 3h7.7l8.6 8.6a2 2 0 0 1 0 2.8l-6.4 6.4a2 2 0 0 1-2.8 0L3 12.2Z" />
			<circle cx="8.2" cy="8.2" r="1.2" />
		</>
	),
	all: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />,
	code: <path d="m7 6-6 6 6 6m10-12 6 6-6 6m-3-15-4 18" />,
	cup: <path d="M3 9h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5ZM17 10h1.5a3 3 0 0 1 0 6H17M6 3v2m4-2v2m4-2v2" />,
	clock: (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M12 6.5V12l3.5 2" />
		</>
	),
	down: <path d="m6 9 6 6 6-6" />,
	right: <path d="m9.5 6 6 6-6 6" />,
	close: <path d="M6 6l12 12M6 18 18 6" />,
	back: <path d="M20 12H4m7-7-7 7 7 7" />,
	top: <path d="M12 20V4m-7 7 7-7 7 7" />,
	copy: (
		<>
			<rect x="8" y="8" width="12" height="13" rx="2" />
			<path d="M4 16V5a2 2 0 0 1 2-2h9" />
		</>
	),
	check: <path d="m4 12 5 5L20 6" />,
	link: <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2" />,
	toc: <path d="M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4" />,
	sort: <path d="M3 5h12M3 11h8M3 17h5m10-9v12m-4-4 4 4 4-4" />,
	reset: <path d="M4 10a8.3 8.3 0 1 1 1.6 7M3 5v6h6" />,
	doc: <path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12h5M10 15.5h5" />,
	heart: <path d="M12 19.5S3.5 14.4 3.5 8.9A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8.5 1.9c0 5.5-8.5 10.6-8.5 10.6Z" />,
	comment: <path d="M4 5.5h16v10.5H9l-5 4z" />,
	eye: <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />,
};

export type IconName = keyof typeof PATHS;

export default function Icon({ name, className }: { name: IconName; className?: string }) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
			{PATHS[name]}
		</svg>
	);
}
