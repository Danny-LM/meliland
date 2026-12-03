export function formatTime(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
	const total = Math.floor(seconds);
	const hours = Math.floor(total / 3600);
	const mins = Math.floor((total % 3600) / 60);
	const secs = total % 60;
	const ss = String(secs).padStart(2, '0');

	return hours > 0 ? `${hours}:${String(mins).padStart(2, '0')}:${ss}` : `${mins}:${ss}`;
}

export function formatDuration(seconds: number): string {
	return seconds > 0 && Number.isFinite(seconds) ? formatTime(seconds) : '--:--';
}

export function parseDuration(value: unknown): number | undefined {
	if (typeof value === 'number') return value > 0 && Number.isFinite(value) ? value : undefined;
	if (typeof value !== 'string') return undefined;

	const text = value.trim();
	if (/^\d+(\.\d+)?$/.test(text)) return parseDuration(Number(text));

	const match = /^(?:(\d+):)?(\d{1,2}):(\d{2}(?:\.\d+)?)$/.exec(text);
	if (!match) return undefined;

	const hours = Number(match[1] ?? 0);
	const mins = Number(match[2]);
	const secs = Number(match[3]);
	if (mins > 59 && match[1] !== undefined) return undefined;
	if (secs >= 60) return undefined;

	return parseDuration(hours * 3600 + mins * 60 + secs);
}

export function formatSpoken(seconds: number): string {
	if (!Number.isFinite(seconds) || seconds < 0) return '0 segundos';
	const total = Math.floor(seconds);
	const mins = Math.floor(total / 60);
	const secs = total % 60;
	const parts: string[] = [];
	if (mins > 0) parts.push(`${mins} ${mins === 1 ? 'minuto' : 'minutos'}`);
	if (secs > 0 || mins === 0) parts.push(`${secs} ${secs === 1 ? 'segundo' : 'segundos'}`);

	return parts.join(' ');
}

export function clampTime(seconds: number, duration: number): number {
	if (!Number.isFinite(seconds)) return 0;
	const max = duration > 0 && Number.isFinite(duration) ? duration : Number.POSITIVE_INFINITY;

	return Math.min(Math.max(0, seconds), max);
}

export function progressPercent(currentTime: number, duration: number): number {
	if (!(duration > 0) || !Number.isFinite(currentTime)) return 0;

	return Math.min(100, Math.max(0, (currentTime / duration) * 100));
}
