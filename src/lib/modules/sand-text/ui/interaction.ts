import type { SandTextEngine } from '../engine/SandTextEngine';

export interface InteractionOptions {
	blow: boolean;
	tapToScatter: boolean;
	tilt: boolean;
}

const TAP_MAX_MS = 280;
const TAP_MAX_MOVE_PX = 10;
const MAX_FORCE = 700;
const TILT_MAX_WIND = 260;

type OrientationCtor = typeof DeviceOrientationEvent & {
	requestPermission?: () => Promise<'granted' | 'denied'>;
};

export function attachInteraction(
	host: HTMLElement,
	engine: SandTextEngine,
	getOptions: () => InteractionOptions
): () => void {
	let lastX = 0;
	let lastY = 0;
	let lastTime = 0;
	let downX = 0;
	let downY = 0;
	let downTime = 0;
	let tiltListening = false;
	let disposed = false;

	const local = (event: PointerEvent) => {
		const rect = host.getBoundingClientRect();

		return { x: event.clientX - rect.left, y: event.clientY - rect.top };
	};

	const clampForce = (value: number) => Math.max(-MAX_FORCE, Math.min(MAX_FORCE, value));

	const onMove = (event: PointerEvent) => {
		if (!getOptions().blow) return;

		const { x, y } = local(event);
		const now = event.timeStamp;
		const dt = (now - lastTime) / 1000;

		if (lastTime > 0 && dt > 0 && dt < 0.2) {
			const vx = (x - lastX) / dt;
			const vy = (y - lastY) / dt;
			engine.blowAt(x, y, clampForce(vx * 0.5), clampForce(vy * 0.3));
		}

		lastX = x;
		lastY = y;
		lastTime = now;
	};

	const onLeave = () => {
		lastTime = 0;
	};

	const onDown = (event: PointerEvent) => {
		const { x, y } = local(event);
		downX = x;
		downY = y;
		downTime = event.timeStamp;
	};

	const onUp = (event: PointerEvent) => {
		const options = getOptions();
		const { x, y } = local(event);
		const quick = event.timeStamp - downTime <= TAP_MAX_MS;
		const still = Math.hypot(x - downX, y - downY) <= TAP_MAX_MOVE_PX;
		if (!quick || !still) return;

		if (options.tapToScatter) engine.scatter();
		if (options.tilt && !tiltListening) void enableTilt();
	};

	const onOrientation = (event: DeviceOrientationEvent) => {
		if (!getOptions().tilt || event.gamma === null) {
			engine.setExternalWind(0);
			return;
		}
		const normalized = Math.max(-45, Math.min(45, event.gamma)) / 45;
		engine.setExternalWind(normalized * TILT_MAX_WIND);
	};

	async function enableTilt(): Promise<void> {
		if (disposed || tiltListening || typeof window === 'undefined') return;
		if (typeof DeviceOrientationEvent === 'undefined') return;

		const ctor = DeviceOrientationEvent as OrientationCtor;
		if (typeof ctor.requestPermission === 'function') {
			try {
				if ((await ctor.requestPermission()) !== 'granted') return;
			} catch {
				return;
			}
		}
		if (disposed) return;

		window.addEventListener('deviceorientation', onOrientation);
		tiltListening = true;
	}

	host.addEventListener('pointermove', onMove, { passive: true });
	host.addEventListener('pointerleave', onLeave, { passive: true });
	host.addEventListener('pointerdown', onDown, { passive: true });
	host.addEventListener('pointerup', onUp, { passive: true });

	if (getOptions().tilt && typeof DeviceOrientationEvent !== 'undefined') {
		const ctor = DeviceOrientationEvent as OrientationCtor;
		if (typeof ctor.requestPermission !== 'function') void enableTilt();
	}

	return () => {
		disposed = true;
		host.removeEventListener('pointermove', onMove);
		host.removeEventListener('pointerleave', onLeave);
		host.removeEventListener('pointerdown', onDown);
		host.removeEventListener('pointerup', onUp);
		if (tiltListening) window.removeEventListener('deviceorientation', onOrientation);
		engine.setExternalWind(0);
	};
}
