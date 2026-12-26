// Predicted positions and constraints in screen-space artboard pixels (512 px square).
export type Vec = readonly [number, number];
export const mix = (a: Vec, b: Vec, t: number): Vec => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];
export const limit = (v: number, a: number, b: number) =>
	Math.max(a, Math.min(b, v));
export const distance = (a: Vec, b: Vec) =>
	Math.hypot(b[0] - a[0], b[1] - a[1]);
const STEP = 1 / 120;
const GRAVITY = 1250;
const DEFAULT_TILT = Math.PI * 0.3;

type ChainLimits = {
	readonly carry?: number;
	readonly tilt?: number;
	readonly bend?: number;
	readonly drag?: number;
};

/** Contact may settle in only after the FK sole actually approaches the floor at low speed. */
export class LandingContact {
	#stable = 0;
	#weight = 0;
	#lastHeight: number | undefined;
	step(dt: number, height: number, tilt: number, grabbed: boolean) {
		const speed =
			this.#lastHeight === undefined
				? 0
				: (height - this.#lastHeight) / Math.max(dt, 1 / 240);
		this.#lastHeight = height;
		const stable =
			!grabbed &&
			Math.abs(height) < 3.5 &&
			Math.abs(speed) < 20 &&
			Math.abs(tilt) < 5;
		this.#stable = stable ? this.#stable + dt : 0;
		const target = this.#stable > 0.1 ? 1 : 0;
		this.#weight +=
			(target - this.#weight) * (1 - Math.exp(-dt * (target ? 7 : 15)));
		return this.#weight;
	}
}

/** A small floor correction can never create a much deeper knee bend than the animated pose. */
export function softenLimb(
	fk: readonly [Vec, Vec, Vec],
	solved: readonly [Vec, Vec, Vec],
	maxAngle: number,
): readonly [Vec, Vec, Vec] {
	const points: [Vec, Vec, Vec] = [fk[0], fk[1], fk[2]];
	for (const i of [0, 1] as const) {
		const restAngle = Math.atan2(
			fk[i + 1][1] - fk[i][1],
			fk[i + 1][0] - fk[i][0],
		);
		const target = Math.atan2(
			solved[i + 1][1] - solved[i][1],
			solved[i + 1][0] - solved[i][0],
		);
		const delta = Math.atan2(
			Math.sin(target - restAngle),
			Math.cos(target - restAngle),
		);
		const angle = restAngle + limit(delta, -maxAngle, maxAngle);
		const length = distance(fk[i], fk[i + 1]);
		points[i + 1] = [
			points[i][0] + Math.cos(angle) * length,
			points[i][1] + Math.sin(angle) * length,
		];
	}
	return points;
}

/** Rotation and uniform scale mapping one rest bone onto its two solved endpoints. */
export function boneMap(a: Vec, b: Vec, p: Vec, q: Vec) {
	const dx = b[0] - a[0];
	const dy = b[1] - a[1];
	const ex = q[0] - p[0];
	const ey = q[1] - p[1];
	const length2 = dx * dx + dy * dy;
	const c = (dx * ex + dy * ey) / length2;
	const s = (dx * ey - dy * ex) / length2;
	return (x: number, y: number): Vec => [
		p[0] + c * (x - a[0]) - s * (y - a[1]),
		p[1] + s * (x - a[0]) + c * (y - a[1]),
	];
}

/** Two-bone IK. Bend to the side implied by the artwork; clamp unreachable targets. */
export function solveLimb(
	hip: Vec,
	target: Vec,
	upper: number,
	lower: number,
	bend: -1 | 1,
): readonly [Vec, Vec, Vec] {
	const dx = target[0] - hip[0];
	const dy = target[1] - hip[1];
	const length = Math.hypot(dx, dy);
	const ux = length > 1e-6 ? dx / length : 0;
	const uy = length > 1e-6 ? dy / length : 1;
	const reach = limit(
		length,
		Math.abs(upper - lower) + 0.01,
		upper + lower - 0.01,
	);
	const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
	const height = bend * Math.sqrt(Math.max(0, upper * upper - along * along));
	return [
		hip,
		[hip[0] + ux * along - uy * height, hip[1] + uy * along + ux * height],
		[hip[0] + ux * reach, hip[1] + uy * reach],
	];
}

/** Damped Verlet chains, with kinematic roots, length constraints and downward angular limits.
 * The same solved vertices drive skinning and the inspector. No renderer state enters the solver. */
export class ConstraintChain {
	readonly lengths: readonly number[];
	#current: Vec[] = [];
	#previous: Vec[] = [];
	#anchor: Vec | undefined;
	#time = 0;
	readonly #limits: ChainLimits;
	constructor(rest: readonly Vec[], limits: ChainLimits = {}) {
		this.#limits = limits;
		this.lengths = rest.slice(1).map((p, i) => distance(rest[i], p));
	}
	reset(points: readonly Vec[]) {
		this.#current = [...points];
		this.#previous = [...points];
		this.#anchor = points[0];
		this.#time = 0;
		return this.#current;
	}
	step(
		seconds: number,
		initial: readonly Vec[],
		stiffness = 1,
		damping = 1,
		wind = 0,
	): readonly Vec[] {
		const root = initial[0];
		if (
			!this.#anchor ||
			distance(this.#anchor, root) > 95 ||
			seconds > 0.12
		)
			return this.reset(initial);
		const start = this.#anchor;
		this.#time += limit(seconds, 0, 0.05);
		const steps = Math.min(6, Math.floor(this.#time / STEP));
		if (steps === 0) return [root, ...this.#current.slice(1)];
		this.#time -= steps * STEP;
		this.#anchor = root;
		const drag = Math.exp(
			-(this.#limits.drag ?? 8) * limit(damping, 0.25, 2.5) * STEP,
		);
		const tiltLimit = this.#limits.tilt ?? DEFAULT_TILT;
		const bendLimit = this.#limits.bend ?? 0.75;
		// Part of the root displacement advects the loose material, instead of kicking it with the entire jump.
		const carry = this.#limits.carry ?? 0;
		const carried: Vec = [
			((root[0] - start[0]) * carry) / steps,
			((root[1] - start[1]) * carry) / steps,
		];
		const bend = limit(0.07 * stiffness, 0.015, 0.32);
		for (let step = 0; step < steps; step++) {
			this.#current[0] = mix(start, root, (step + 1) / steps);
			for (let i = 1; i < this.#current.length; i++) {
				const p = this.#current[i];
				const prev = this.#previous[i];
				this.#previous[i] = [p[0] + carried[0], p[1] + carried[1]];
				this.#current[i] = [
					p[0] +
						carried[0] +
						(p[0] - prev[0]) * drag +
						wind * STEP * STEP,
					p[1] +
						carried[1] +
						(p[1] - prev[1]) * drag +
						GRAVITY * STEP * STEP,
				];
			}
			// Pull the parents toward their children before pinning the root and enforcing exact lengths.
			for (let i = this.lengths.length; i > 1; i--) {
				const a = this.#current[i - 1];
				const b = this.#current[i];
				const length = distance(a, b);
				if (length > 1e-6)
					this.#current[i - 1] = mix(
						a,
						b,
						((length - this.lengths[i - 1]) / length) * 0.26,
					);
			}
			let parentAngle = 0;
			for (let i = 1; i < this.#current.length; i++) {
				const a = this.#current[i - 1];
				const b = this.#current[i];
				const l = this.lengths[i - 1];
				const raw = Math.atan2(b[0] - a[0], b[1] - a[1]);
				const angle = limit(
					limit(
						raw,
						parentAngle - bendLimit,
						parentAngle + bendLimit,
					) *
						(1 - bend) +
						parentAngle * bend,
					-tiltLimit,
					tiltLimit,
				);
				this.#current[i] = [
					a[0] + Math.sin(angle) * l,
					a[1] + Math.cos(angle) * l,
				];
				parentAngle = angle;
			}
		}
		return this.#current;
	}
}
