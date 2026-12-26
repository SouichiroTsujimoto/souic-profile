// The two long side locks as ribbons. Each hangs from the crown's parting: its lattice follows the drawn lock, one rung
// across it after the other, and swinging bends the line through their middles. So a lock keeps its length and width.
import { type Vec, limit } from "./avatar-physics";

export type LockId = "frontLeft" | "frontRight";
/** One across the lock, from its outer edge to its inner one, in px of the artboard. */
type Rung = readonly [outer: Vec, inner: Vec];

/** Traced from the art, from the parting to the tip. */
const RUNGS: Record<LockId, readonly Rung[]> = {
	frontLeft: [
		[
			[238, 26],
			[238, 50],
		],
		[
			[216, 28],
			[226, 54],
		],
		[
			[198, 37],
			[219, 64],
		],
		[
			[182, 53],
			[213, 80],
		],
		[
			[169, 74],
			[209, 97],
		],
		[
			[161, 98],
			[204, 112],
		],
		[
			[157, 122],
			[199, 128],
		],
		[
			[158, 148],
			[193, 150],
		],
		[
			[161, 173],
			[187, 173],
		],
		[
			[165, 199],
			[189, 198],
		],
		[
			[169, 224],
			[191, 222],
		],
		[
			[174, 248],
			[195, 244],
		],
		[
			[181, 266],
			[199, 262],
		],
		[
			[192, 284],
			[206, 279],
		],
	],
	frontRight: [
		[
			[246, 26],
			[246, 50],
		],
		[
			[266, 24],
			[257, 57],
		],
		[
			[286, 33],
			[265, 70],
		],
		[
			[301, 49],
			[273, 85],
		],
		[
			[313, 70],
			[280, 101],
		],
		[
			[320, 92],
			[286, 116],
		],
		[
			[325, 118],
			[292, 131],
		],
		[
			[327, 145],
			[299, 149],
		],
		[
			[326, 170],
			[302, 171],
		],
		[
			[322, 197],
			[297, 194],
		],
		[
			[316, 221],
			[291, 215],
		],
		[
			[308, 243],
			[288, 233],
		],
		[
			[297, 260],
			[283, 249],
		],
		[
			[282, 278],
			[273, 265],
		],
	],
};
const COLS = 6;
/** How far the tip goes at the ends of the range, outward and in towards the face. */
const SWING = { out: 66, in: 17.4 } as const;
/** The same of the lower part, which lags behind, and from where on it bends, in shares of the length. */
const LAG = { out: 34, in: 17.7 } as const;
const LAG_FROM = 0.4;
const FLOAT: Vec = [9.5, -7];
/** The outlines between the rungs are read from this many steps. */
const STEPS = 104;

const mix = (a: Vec, b: Vec, t: number): Vec => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];
/** A smooth line through the points, `at` in points. */
function through(points: readonly Vec[], at: number): Vec {
	const i = Math.min(points.length - 2, Math.floor(at));
	const t = at - i;
	const b = points[i];
	const c = points[i + 1];
	const a = points[i - 1] ?? b;
	const d = points[i + 2] ?? c;
	const axis = (k: 0 | 1) =>
		b[k] +
		0.5 *
			t *
			(c[k] -
				a[k] +
				t *
					(2 * a[k] -
						5 * b[k] +
						4 * c[k] -
						d[k] +
						t * (3 * (b[k] - c[k]) + d[k] - a[k])));
	return [axis(0), axis(1)];
}

const smooth = (from: number, to: number) => (t: number) => {
	const u = limit((t - from) / (to - from), 0, 1);
	return u * u * (3 - 2 * u);
};
type Profile = (t: number) => number;
/**
 * How far each part turns along the way from the parting (0) to the tip (1). Outward it lifts off softly from the parting
 * on; inward the head is in the way, and it bends from the temple on.
 */
const SWING_TURN: { readonly out: Profile; readonly in: Profile } = {
	out: smooth(0, 0.6),
	in: smooth(0.27, 0.8),
};
const LAG_TURN = { out: smooth(LAG_FROM, 1), in: smooth(LAG_FROM, 1) };

function makeLock(id: LockId) {
	const rungs = RUNGS[id];
	const out = id === "frontLeft" ? -1 : 1;
	const at = (i: number) => (i / STEPS) * (rungs.length - 1);
	const range = Array.from({ length: STEPS + 1 }, (_, i) => i);
	const outer = range.map((i) =>
		through(
			rungs.map((r) => r[0]),
			at(i),
		),
	);
	const inner = range.map((i) =>
		through(
			rungs.map((r) => r[1]),
			at(i),
		),
	);
	const middle = range.map((i) => mix(outer[i], inner[i], 0.5));
	const way = [0];
	for (const i of range.slice(1))
		way.push(
			way[i - 1] +
				Math.hypot(
					middle[i][0] - middle[i - 1][0],
					middle[i][1] - middle[i - 1][1],
				),
		);
	const share = way.map((w) => w / way[STEPS]);

	/** The middle line with each step of it turned, in radians. */
	const bent = (turn: (t: number) => number) => {
		const line: Vec[] = [middle[0]];
		for (const i of range.slice(1)) {
			const a = turn((share[i] + share[i - 1]) / 2);
			const dx = middle[i][0] - middle[i - 1][0];
			const dy = middle[i][1] - middle[i - 1][1];
			const [x, y] = line[i - 1];
			line.push([
				x + dx * Math.cos(a) - dy * Math.sin(a),
				y + dx * Math.sin(a) + dy * Math.cos(a),
			]);
		}
		return line;
	};
	/** The turn that takes the tip `px` to the right. */
	const turnFor = (px: number, profile: Profile) => {
		let [lo, hi] = [-1.2, 1.2];
		for (let i = 0; i < 40; i++) {
			const mid = (lo + hi) / 2;
			if (bent((t) => mid * profile(t))[STEPS][0] - middle[STEPS][0] < px)
				hi = mid;
			else lo = mid;
		}
		return (lo + hi) / 2;
	};
	/** Its turn at each step, for a value from -1 (left) to 1 (right). */
	const turns = (
		far: { readonly out: number; readonly in: number },
		profile: { readonly out: Profile; readonly in: Profile },
	) => {
		const [l, r] =
			out > 0 ? (["in", "out"] as const) : (["out", "in"] as const);
		const left = turnFor(-far[l], profile[l]);
		const right = turnFor(far[r], profile[r]);
		// One bow through left, rest and right, so that passing rest never jerks.
		return (v: number) => (t: number) => {
			const a = left * profile[l](t);
			const b = right * profile[r](t);
			return (v * (b - a)) / 2 + (v * v * (b + a)) / 2;
		};
	};
	const swing = turns(SWING, SWING_TURN);
	const lag = turns(LAG, LAG_TURN);

	const side = (i: number, x: number, y: number) => {
		const [ox, oy] = outer[i];
		const [ix, iy] = inner[i];
		return out * ((ix - ox) * (y - oy) - (iy - oy) * (x - ox));
	};
	const known = new Map<string, number>();
	/** The step (with its fraction) whose rung goes through the point: the lowest one, as the rungs meet in the bangs. */
	const stepAt = (x: number, y: number) => {
		const key = `${x},${y}`;
		let step = known.get(key);
		if (step !== undefined) return step;
		step = 0;
		let below = side(STEPS, x, y);
		if (below <= 0) step = STEPS;
		else
			for (let i = STEPS - 1; i >= 0; i--) {
				const here = side(i, x, y);
				if (here <= 0) {
					step = i + here / (here - below);
					break;
				}
				below = here;
			}
		if (known.size < 20_000) known.set(key, step);
		return step;
	};
	const between = <T>(
		step: number,
		of: (i: number) => T,
		join: (a: T, b: T, t: number) => T,
	) => {
		const i = Math.min(STEPS - 1, Math.floor(step));
		return join(of(i), of(i + 1), step - i);
	};
	const line = (a: number, b: number, t: number) => a + (b - a) * t;

	const nodes: readonly Vec[] = rungs.flatMap(([o, i]) =>
		Array.from({ length: COLS }, (_, c) => mix(o, i, c / (COLS - 1))),
	);
	const innerFrom = inner[0][1];
	return {
		nodes,
		rows: rungs.length,
		/** Where its inner edge is at this height; above the parting's lower end, there. */
		innerAt(y: number) {
			if (y <= innerFrom) return inner[0][0];
			const i = inner.findIndex((p) => p[1] >= y);
			if (i < 1) return inner[STEPS][0];
			const [a, b] = [inner[i - 1], inner[i]];
			return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
		},
		bend(value: number, float: number, wave: number) {
			if (value === 0 && float === 0 && wave === 0)
				return (x: number, y: number): Vec => [x, y];
			const s = swing(value);
			const l = lag(wave);
			const turn = (t: number) => s(t) + l(t);
			const swung = bent(turn);
			return (x: number, y: number): Vec => {
				const step = stepAt(x, y);
				if (step === 0) return [x, y];
				const t = between(step, (i) => share[i], line);
				const from = between(step, (i) => middle[i], mix);
				const to = between(step, (i) => swung[i], mix);
				const a = turn(t);
				const dx = x - from[0];
				const dy = y - from[1];
				const cos = Math.cos(a) - 1;
				const sin = Math.sin(a);
				const f = float * t * t;
				return [
					x +
						(to[0] - from[0]) +
						dx * cos -
						dy * sin +
						out * FLOAT[0] * f,
					y + (to[1] - from[1]) + dx * sin + dy * cos + FLOAT[1] * f,
				];
			};
		},
	};
}

export const LOCKS = {
	frontLeft: makeLock("frontLeft"),
	frontRight: makeLock("frontRight"),
} as const;
export const LOCK_COLS = COLS;
