export function scopeIconIds(body: string, prefix: string): string {
	const ids = new Set<string>();
	for (const match of body.matchAll(/\sid\s*=\s*["']([^"']+)["']/gi)) ids.add(match[1]);
	if (ids.size === 0) return body;

	const safePrefix = prefix.replace(/[^\w-]/g, '');
	let result = body;

	for (const id of ids) {
		const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const scoped = `${safePrefix}-${id}`;

		result = result
			.replace(new RegExp(`(\\sid\\s*=\\s*["'])${escaped}(["'])`, 'g'), `$1${scoped}$2`)
			.replace(new RegExp(`url\\(\\s*(["']?)#${escaped}\\1\\s*\\)`, 'g'), `url($1#${scoped}$1)`)
			.replace(
				new RegExp(`((?:xlink:)?href\\s*=\\s*["'])#${escaped}(["'])`, 'g'),
				`$1#${scoped}$2`
			);
	}

	return result;
}

export function hasInternalIds(body: string): boolean {
	return /\sid\s*=\s*["'][^"']+["']/i.test(body);
}
