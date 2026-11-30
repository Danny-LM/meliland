export const MAX_QUALITY_LEVEL = 3;

export function computeCellSize(
	width: number,
	preferredParticleSize: number,
	qualityLevel = 0
): number {
	const preferred = Math.max(2, Math.round(preferredParticleSize));
	const base = width < 600 ? Math.min(preferred, 2) : preferred;
	const level = Math.max(0, Math.min(MAX_QUALITY_LEVEL, Math.floor(qualityLevel)));

	return base + level;
}
