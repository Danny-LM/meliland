let segmenter: Intl.Segmenter | null | undefined;

function getSegmenter(): Intl.Segmenter | null {
	if (segmenter !== undefined) return segmenter;
	segmenter =
		typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
			? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
			: null;

	return segmenter;
}

export function splitGraphemes(text: string): string[] {
	const seg = getSegmenter();
	const normalized = text.normalize('NFC');

	if (seg) return Array.from(seg.segment(normalized), (part) => part.segment);

	return Array.from(normalized);
}

export function isBlankGrapheme(grapheme: string): boolean {
	return grapheme.trim().length === 0;
}
