import { splitGraphemes } from './graphemes';

type Measure = (text: string) => number;

function breakLongWord(word: string, maxWidth: number, measure: Measure): string[] {
	const parts: string[] = [];
	let current = '';

	for (const grapheme of splitGraphemes(word)) {
		const candidate = current + grapheme;
		if (current && measure(candidate) > maxWidth) {
			parts.push(current);
			current = grapheme;
		} else {
			current = candidate;
		}
	}

	if (current) parts.push(current);

	return parts;
}

function wrapParagraph(paragraph: string, maxWidth: number, measure: Measure): string[] {
	const words = paragraph.trim().split(/\s+/).filter(Boolean);
	const lines: string[] = [];
	let current = '';

	for (const word of words) {
		const pieces = measure(word) > maxWidth ? breakLongWord(word, maxWidth, measure) : [word];

		for (const piece of pieces) {
			const candidate = current ? `${current} ${piece}` : piece;
			if (!current || measure(candidate) <= maxWidth) {
				current = candidate;
			} else {
				lines.push(current);
				current = piece;
			}
		}
	}

	if (current) lines.push(current);

	return lines;
}

export function wrapText(text: string, maxWidth: number, measure: Measure): string[] {
	const lines: string[] = [];

	for (const paragraph of text.split(/\r?\n/)) {
		if (!paragraph.trim()) continue;
		lines.push(...wrapParagraph(paragraph, maxWidth, measure));
	}

	return lines.length > 0 ? lines : [text.trim()];
}
