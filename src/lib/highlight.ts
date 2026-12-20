import { createHighlighterCoreSync, type ThemeRegistration } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import css from 'shiki/langs/css.mjs';
import diff from 'shiki/langs/diff.mjs';
import html from 'shiki/langs/html.mjs';
import java from 'shiki/langs/java.mjs';
import javascript from 'shiki/langs/javascript.mjs';
import json from 'shiki/langs/json.mjs';
import kotlin from 'shiki/langs/kotlin.mjs';
import rust from 'shiki/langs/rust.mjs';
import shellscript from 'shiki/langs/shellscript.mjs';
import sql from 'shiki/langs/sql.mjs';
import tsx from 'shiki/langs/tsx.mjs';
import typescript from 'shiki/langs/typescript.mjs';
import xml from 'shiki/langs/xml.mjs';
import yaml from 'shiki/langs/yaml.mjs';

// 시안의 코드 색(키워드 연보라, 문자열 민트, 숫자 금색)을 shiki 테마로 옮겼다.
const theme: ThemeRegistration = {
	name: 'deep-thought',
	type: 'dark',
	colors: { 'editor.background': '#00000000', 'editor.foreground': '#e6e0ed' },
	tokenColors: [
		{ scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#8f84a3', fontStyle: 'italic' } },
		{ scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.operator.new', 'variable.language', 'constant.language'], settings: { foreground: '#dfb6ff' } },
		{ scope: ['string', 'string.quoted', 'string.template', 'markup.inserted'], settings: { foreground: '#a2ead3' } },
		{ scope: ['constant.numeric', 'constant.character', 'markup.deleted'], settings: { foreground: '#ffda9e' } },
		{ scope: ['entity.name.function', 'support.function', 'meta.annotation', 'storage.type.annotation', 'punctuation.definition.annotation'], settings: { foreground: '#ffe9c7' } },
		{ scope: ['entity.name.type', 'entity.name.class', 'support.class', 'support.type', 'entity.name.tag'], settings: { foreground: '#f6c1d9' } },
		{ scope: ['entity.other.attribute-name', 'support.type.property-name', 'variable.other.property'], settings: { foreground: '#c9d7ff' } },
	],
};

// 빌드 중 비동기 작업을 만들지 않도록 동기 하이라이터와 JS 정규식 엔진을 쓴다.
const highlighter = createHighlighterCoreSync({
	themes: [theme],
	langs: [css, diff, html, java, javascript, json, kotlin, rust, shellscript, sql, tsx, typescript, xml, yaml],
	engine: createJavaScriptRegexEngine(),
});

const ALIASES: Record<string, string> = { kt: 'kotlin', ts: 'typescript', js: 'javascript', rs: 'rust', sh: 'shellscript', bash: 'shellscript', shell: 'shellscript', yml: 'yaml' };

export function highlight(code: string, lang: string) {
	const name = ALIASES[lang] ?? lang;
	const known = highlighter.getLoadedLanguages().includes(name);
	return highlighter.codeToHtml(code, { lang: known ? name : 'text', theme: 'deep-thought' }).replace('<pre', '<pre tabindex="0"');
}
