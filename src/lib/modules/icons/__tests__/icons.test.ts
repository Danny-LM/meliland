import { describe, expect, it } from 'vitest';
import { buildIconList, parseIcon, parseRootAttributes } from '../parse';
import { scopeIconIds } from '../scope';
import { findUnsafeSvg } from '../security';

const lucide = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
  fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M0 0h24"/></svg>`;

describe('parseIcon', () => {
	it('preserves presentation attributes from the root <svg> element', () => {
		const result = parseIcon('/x/heart.svg', lucide);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.icon.attrs).toMatchObject({
			fill: 'none',
			stroke: 'currentColor',
			'stroke-width': '2',
			'stroke-linecap': 'round',
			'stroke-linejoin': 'round'
		});
		expect(result.icon.attrs).not.toHaveProperty('width');
		expect(result.icon.label).toBe('Heart');
		expect(result.icon.body).toBe('<path d="M0 0h24"/>');
	});

	it('uses the default viewBox when none is provided', () => {
		const result = parseIcon('a.svg', '<svg><path d="M0 0"/></svg>');
		expect(result.ok && result.icon.viewBox).toBe('0 0 24 24');
	});

	it('rejects empty or malformed SVGs', () => {
		expect(parseIcon('a.svg', 'nada').ok).toBe(false);
		expect(parseIcon('a.txt', '<svg></svg>').ok).toBe(false);
	});

	it('ignores unsupported root attributes', () => {
		expect(parseRootAttributes('<svg onload="x()" class="a" fill="red">')).toEqual({ fill: 'red' });
	});
});

describe('security', () => {
	it.each([
		'<svg><script>alert(1)</script></svg>',
		'<svg><foreignObject><div/></foreignObject></svg>',
		'<svg><a href="javascript:alert(1)"><path/></a></svg>',
		'<svg><path onclick="x()"/></svg>'
	])('rejects %s', (svg) => {
		expect(findUnsafeSvg(svg).length).toBeGreaterThan(0);
		expect(parseIcon('a.svg', svg).ok).toBe(false);
	});

	it('accepts a valid SVG', () => {
		expect(findUnsafeSvg(lucide)).toEqual([]);
	});
});

describe('scopeIconIds', () => {
	const body =
		'<defs><linearGradient id="g"/><clipPath id="c"/></defs><path fill="url(#g)" clip-path="url(\'#c\')"/><use href="#g"/>';

	it('prefixes IDs and their references', () => {
		const out = scopeIconIds(body, 'i1');
		expect(out).toContain('id="i1-g"');
		expect(out).toContain('url(#i1-g)');
		expect(out).toContain("url('#i1-c')");
		expect(out).toContain('href="#i1-g"');
	});

	it('ensures separate instances do not share IDs', () => {
		expect(scopeIconIds(body, 'a')).not.toBe(scopeIconIds(body, 'b'));
	});

	it('leaves bodies without IDs unchanged', () => {
		expect(scopeIconIds('<path d="M0"/>', 'x')).toBe('<path d="M0"/>');
	});
});

describe('buildIconList', () => {
	it('warns about duplicates and discarded entries, and sorts by ID', () => {
		const warnings: string[] = [];
		const list = buildIconList(
			[
				['/a/z.svg', lucide],
				['/a/b.svg', lucide],
				['/b/b.svg', lucide],
				['/a/mal.svg', '<svg><script/></svg>']
			],
			(m) => warnings.push(m)
		);
		expect(list.map((i) => i.id)).toEqual(['b', 'z']);
		expect(warnings.some((w) => w.includes('duplicate'))).toBe(true);
		expect(warnings.some((w) => w.includes('skipped'))).toBe(true);
	});
});
