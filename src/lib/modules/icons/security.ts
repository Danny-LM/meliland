const UNSAFE_PATTERNS: ReadonlyArray<readonly [RegExp, string]> = [
	[/<\s*script\b/i, '<script>'],
	[/<\s*foreignObject\b/i, '<foreignObject>'],
	[/<\s*iframe\b/i, '<iframe>'],
	[/<\s*(?:embed|object)\b/i, '<embed>/<object>'],
	[/\son[a-z]+\s*=/i, 'atributo de evento (on*)'],
	[
		/(?:href|src)\s*=\s*["']?\s*(?:javascript|data\s*:\s*text\/html)/i,
		'URL javascript:/data:text/html'
	],
	[/javascript\s*:/i, 'javascript:']
];

export function findUnsafeSvg(svg: string): string[] {
	return UNSAFE_PATTERNS.filter(([pattern]) => pattern.test(svg)).map(([, label]) => label);
}
