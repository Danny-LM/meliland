export function formatFont(
	fontWeight: number | string,
	fontSize: number,
	fontFamily: string
): string {
	return `${fontWeight} ${Math.round(fontSize)}px ${fontFamily}`;
}

function fontsApi(): FontFaceSet | null {
	return typeof document !== 'undefined' && 'fonts' in document ? document.fonts : null;
}

export function isFontReady(
	fontWeight: number | string,
	fontFamily: string,
	sample = 'Aa'
): boolean {
	const fonts = fontsApi();
	if (!fonts) return true;

	try {
		return fonts.check(formatFont(fontWeight, 32, fontFamily), sample);
	} catch {
		return true;
	}
}

export async function loadFonts(
	specs: ReadonlyArray<{ fontWeight: number | string; fontFamily: string; sample?: string }>,
	timeoutMs = 1500
): Promise<void> {
	const fonts = fontsApi();
	if (!fonts || specs.length === 0) return;

	const unique = new Map<string, string>();
	for (const spec of specs) {
		unique.set(formatFont(spec.fontWeight, 32, spec.fontFamily), spec.sample ?? 'Aa');
	}

	const loads = Promise.all(
		[...unique].map(([font, sample]) => fonts.load(font, sample).catch(() => []))
	).then(() => undefined);

	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<void>((resolve) => {
		timer = setTimeout(resolve, timeoutMs);
	});

	try {
		await Promise.race([loads, timeout]);
	} finally {
		if (timer !== undefined) clearTimeout(timer);
	}
}
