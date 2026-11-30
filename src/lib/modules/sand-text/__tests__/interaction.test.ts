// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SandTextEngine } from '../engine/SandTextEngine';
import { attachInteraction, type InteractionOptions } from '../ui/interaction';

function setup(options: Partial<InteractionOptions> = {}) {
	const host = document.createElement('div');
	document.body.appendChild(host);
	host.getBoundingClientRect = () => ({ left: 10, top: 20, width: 400, height: 300 }) as DOMRect;

	const engine = {
		blowAt: vi.fn(),
		scatter: vi.fn(),
		setExternalWind: vi.fn()
	};
	const opts: InteractionOptions = { blow: true, tapToScatter: true, tilt: false, ...options };
	const detach = attachInteraction(host, engine as unknown as SandTextEngine, () => opts);

	const fire = (type: string, x: number, y: number, timeStamp: number) => {
		const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true });
		Object.defineProperty(event, 'timeStamp', { value: timeStamp });
		host.dispatchEvent(event);
	};

	return { host, engine, detach, fire, opts };
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('attachInteraction', () => {
	it('blows at local coordinates using pointer velocity', () => {
		const { engine, fire } = setup();
		fire('pointermove', 110, 120, 1000);
		fire('pointermove', 160, 120, 1050);

		expect(engine.blowAt).toHaveBeenCalledTimes(1);
		const [x, y, forceX, forceY] = engine.blowAt.mock.calls[0];
		expect(x).toBe(150);
		expect(y).toBe(100);
		expect(forceX).toBeGreaterThan(0);
		expect(forceX).toBeLessThanOrEqual(700);
		expect(forceY).toBe(0);
	});

	it('does not blow when `blow: false`', () => {
		const { engine, fire } = setup({ blow: false });
		fire('pointermove', 0, 0, 1000);
		fire('pointermove', 100, 0, 1050);
		expect(engine.blowAt).not.toHaveBeenCalled();
	});

	it('ignores long pauses between movements (preventing massive impulses)', () => {
		const { engine, fire } = setup();
		fire('pointermove', 0, 0, 1000);
		fire('pointermove', 300, 0, 2000);
		expect(engine.blowAt).not.toHaveBeenCalled();
	});

	it('a short, stationary tap scatters the text', () => {
		const { engine, fire } = setup();
		fire('pointerdown', 50, 50, 1000);
		fire('pointerup', 52, 51, 1100);
		expect(engine.scatter).toHaveBeenCalledTimes(1);
	});

	it('dragging or holding the pointer down does NOT scatter the text', () => {
		const { engine, fire } = setup();
		fire('pointerdown', 50, 50, 1000);
		fire('pointerup', 150, 50, 1100);
		fire('pointerdown', 50, 50, 2000);
		fire('pointerup', 50, 50, 2600);
		expect(engine.scatter).not.toHaveBeenCalled();
	});

	it('`tapToScatter: false` disables scattering', () => {
		const { engine, fire } = setup({ tapToScatter: false });
		fire('pointerdown', 50, 50, 1000);
		fire('pointerup', 50, 50, 1100);
		expect(engine.scatter).not.toHaveBeenCalled();
	});

	it('reads options on every event (reactive props)', () => {
		const { engine, fire, opts } = setup({ blow: false });
		fire('pointermove', 0, 0, 1000);
		opts.blow = true;
		fire('pointermove', 60, 0, 1050);
		fire('pointermove', 120, 0, 1100);
		expect(engine.blowAt).toHaveBeenCalled();
	});

	it('removes event listeners and stops the wind when detached', () => {
		const { engine, fire, detach } = setup();
		detach();
		fire('pointermove', 0, 0, 1000);
		fire('pointermove', 100, 0, 1050);
		fire('pointerdown', 0, 0, 2000);
		fire('pointerup', 0, 0, 2050);
		expect(engine.blowAt).not.toHaveBeenCalled();
		expect(engine.scatter).not.toHaveBeenCalled();
		expect(engine.setExternalWind).toHaveBeenCalledWith(0);
	});
});
