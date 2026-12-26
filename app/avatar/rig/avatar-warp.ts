// Live2D-style 2-stage hierarchical warp deformers (Parent: root-to-tip broad sway, Child: lower-half tip bend).
// The two side locks in front are ribbons of their own (`avatar-lock.ts`).
// Composes `parent(child(x, y))` so tip lag rotates naturally with the parent curve (true C-curve / S-curve / whip-tail).
import { LOCKS, LOCK_COLS, type LockId } from "./avatar-lock";
import { type Vec, limit } from "./avatar-physics";

export type WarpId = "frontLeft" | "frontRight" | "back" | "skirt";
export type WarpValues = Readonly<Record<WarpId, number>>;
export const WARP_IDS = ["frontLeft", "frontRight", "back", "skirt"] as const;
export const NEUTRAL_WARP: WarpValues = {
	frontLeft: 0,
	frontRight: 0,
	back: 0,
	skirt: 0,
};
export const WARP_LABELS: Record<WarpId, string> = {
	frontLeft: "左垂れ髪",
	frontRight: "右垂れ髪",
	back: "後ろ髪",
	skirt: "スカート",
};
type Offsets = readonly Vec[];
type StageCage = {
	readonly x: readonly number[];
	readonly y: readonly number[];
	readonly rowX?: readonly (readonly number[])[];
	readonly topX?: readonly number[];
	readonly botX?: readonly number[];
	readonly fanY0?: number;
	readonly fanY1?: number;
	readonly left: Offsets;
	readonly right: Offsets;
	readonly flare?: Offsets;
};
type HierarchicalCage = {
	readonly parent: StageCage;
	readonly child: StageCage;
};

const zero: Vec = [0, 0];
const grid = (
	x: readonly number[],
	y: readonly number[],
	point: (x: number, y: number, c: number, r: number) => Vec,
): Offsets => y.flatMap((yy, r) => x.map((xx, c) => point(xx, yy, c, r)));
const fanGrid = (
	rowX: readonly (readonly number[])[],
	y: readonly number[],
	point: (x: number, y: number, c: number, r: number) => Vec,
): Offsets => y.flatMap((yy, r) => rowX[r].map((xx, c) => point(xx, yy, c, r)));

/** Where the back hair is hung up, in px of the artboard: above this row it moves exactly with the head. */
export const BACK_ROOT = 104;
/** Moves the authored rows' pinned root (their second) up to `root`: the tips stay, the rows between spread out. */
function hungFrom(root: number, rows: readonly number[]): readonly number[] {
	const [, first] = rows;
	const tip = rows[rows.length - 1];
	return rows.map((y, r) =>
		r === 0
			? root - 16
			: root + ((y - first) * (tip - root)) / (tip - first),
	);
}

// ---------------------------------------------------------------------------
// 1. Back hair (Parent: 13x12 broad flow, Child: lower-half wispy curtain swing)
// ---------------------------------------------------------------------------
const BACK_X = [
	124, 142, 162, 184, 207, 229, 250, 272, 295, 318, 340, 361, 381,
];
const BACK_Y = hungFrom(
	BACK_ROOT,
	[16, 147, 160, 174, 189, 205, 222, 240, 259, 279, 300, 321],
);
// High-pivot Parent sweep right below the root + high-hinge Child (r=3) for rich double-pendulum flow
const rearDrift = [
	0, 0, 4.5, 10.5, 17.0, 23.5, 30.0, 36.0, 41.5, 46.5, 50.5, 54.0,
];
const rearFloat = [
	0, 0, 0.03, 0.09, 0.18, 0.29, 0.42, 0.56, 0.7, 0.82, 0.92, 1.0,
];
const rearChildDrift = [
	0, 0, 0, 0, 2.2, 6.0, 11.4, 17.6, 23.8, 29.4, 33.8, 37.0,
];

const backParentKey = (side: -1 | 1) =>
	grid(BACK_X, BACK_Y, (x, y, _, r) => {
		const depth = rearDrift[r];
		if (depth === 0) return zero;
		const edge = (x - 250) / 130;
		const lead = edge * side;
		const dx = side * depth * (1 + lead * 0.09) + edge * depth * 0.04;
		const len = Math.max(60, y - BACK_ROOT);
		const dy = -((dx * dx) / (2.5 * len) + depth * (0.045 + lead * 0.025));
		return [dx, dy];
	});

const backParentFlare = grid(BACK_X, BACK_Y, (x, _, __, r) => {
	const f = rearFloat[r];
	if (f === 0) return zero;
	const edge = (x - 250) / 130;
	return [edge * f * 13.5, -f * 8.5 * (0.75 + Math.abs(edge) * 0.25)];
});

const backChildKey = (side: -1 | 1) =>
	grid(BACK_X, BACK_Y, (x, y, _, r) => {
		const depth = rearChildDrift[r];
		if (depth === 0) return zero;
		const edge = (x - 250) / 130;
		const lead = edge * side;
		// Outer trailing tips whip slightly further than the center mass
		const dx = side * depth * (1 + Math.abs(edge) * 0.14 + lead * 0.06);
		const len = Math.max(48, y - BACK_Y[5]);
		const dy = -((dx * dx) / (2.6 * len) + depth * 0.035);
		return [dx, dy];
	});

// ---------------------------------------------------------------------------
// 2. Pleated Skirt (11 pleat-aligned fan cols x 10 rows)
//    - Parent: swings from waist seam (y=308) with bell flare & pleat breathing
//    - Child: lower-hem flutter & accordion ripple (y >= 325)
// ---------------------------------------------------------------------------
const SKIRT_Y = [298, 308, 312, 318, 325, 333, 342, 351, 361, 371];
const SKIRT_TOP_X = [207, 213, 219, 227.5, 236, 249, 262, 270, 278, 284.5, 291];
const SKIRT_BOT_X = [171, 182, 193, 207.5, 222, 244, 266, 281, 296, 304, 312];
const SKIRT_ROW_X: readonly (readonly number[])[] = SKIRT_Y.map((y) => {
	const t = limit((y - 308) / (371 - 308), 0, 1);
	return SKIRT_TOP_X.map((x0, c) => x0 + (SKIRT_BOT_X[c] - x0) * t);
});
const SKIRT_COL_KNOTS = SKIRT_TOP_X.map((_, c) => c);
const skirtDrift = [0, 0, 1.8, 4.4, 7.6, 11.2, 14.8, 18.4, 21.8, 25.0];
const skirtGather = [
	0, 0, 0.008, 0.02, 0.034, 0.048, 0.062, 0.075, 0.086, 0.096,
];
const skirtChildDrift = [0, 0, 0, 0, 0.6, 2.4, 5.4, 9.0, 12.6, 15.8];

const skirtParentKey = (side: -1 | 1) =>
	fanGrid(SKIRT_ROW_X, SKIRT_Y, (x, y, c, r) => {
		const depth = skirtDrift[r];
		if (depth === 0) return zero;
		const norm = (x - 250) / 72;
		const lead = norm * side;
		// Uniform horizontal shift across all pleats -> preserves exact 1.0x pleat widths with zero horizontal stretching!
		const dx = side * depth;
		const len = Math.max(24, y - 308);
		// Lift only the swung-out pleats; keep the trailing hem draped down over the hip/thigh
		const liftShare = limit((lead + 0.3) / 1.3, 0, 1);
		const drapeDown = lead < -0.2 ? (-lead - 0.2) * depth * 0.055 : 0;
		const pleatLift = c % 2 === 1 ? depth * 0.025 * liftShare : 0;
		const dy =
			-((depth * depth) / (2.6 * len) + depth * 0.06 + pleatLift) *
				liftShare +
			drapeDown;
		return [dx, dy];
	});

const skirtParentFlare = fanGrid(SKIRT_ROW_X, SKIRT_Y, (x, _, c, r) => {
	const g = skirtGather[r];
	if (g === 0) return zero;
	const width = x - 250;
	const norm = Math.abs(width) / 72;
	const dome = c % 2 === 1 ? 3.5 : 0;
	return [width * g * 1.65, -g * (19 + norm * 7 + dome)];
});

const skirtChildKey = (side: -1 | 1) =>
	fanGrid(SKIRT_ROW_X, SKIRT_Y, (x, y, c, r) => {
		const depth = skirtChildDrift[r];
		if (depth === 0) return zero;
		const norm = (x - 250) / 72;
		const lead = norm * side;
		// Constant pleat width in the 2nd pendulum stage too (no horizontal distortion across pleats)
		const dx = side * depth;
		const len = Math.max(20, y - 325);
		const liftShare = limit((lead + 0.25) / 1.25, 0, 1);
		const pleatLift = c % 2 === 1 ? depth * 0.03 * liftShare : 0;
		const dy =
			-((depth * depth) / (2.5 * len) + depth * 0.045 + pleatLift) *
			liftShare;
		return [dx, dy];
	});

const CAGES: Record<Exclude<WarpId, LockId>, HierarchicalCage> = {
	back: {
		parent: {
			x: BACK_X,
			y: BACK_Y,
			left: backParentKey(-1),
			right: backParentKey(1),
			flare: backParentFlare,
		},
		child: {
			x: BACK_X,
			y: BACK_Y,
			left: backChildKey(-1),
			right: backChildKey(1),
		},
	},
	skirt: {
		parent: {
			x: SKIRT_COL_KNOTS,
			y: SKIRT_Y,
			rowX: SKIRT_ROW_X,
			topX: SKIRT_TOP_X,
			botX: SKIRT_BOT_X,
			fanY0: 308,
			fanY1: 371,
			left: skirtParentKey(-1),
			right: skirtParentKey(1),
			flare: skirtParentFlare,
		},
		child: {
			x: SKIRT_COL_KNOTS,
			y: SKIRT_Y,
			rowX: SKIRT_ROW_X,
			topX: SKIRT_TOP_X,
			botX: SKIRT_BOT_X,
			fanY0: 308,
			fanY1: 371,
			left: skirtChildKey(-1),
			right: skirtChildKey(1),
		},
	},
};

/** Monotone Hermite interpolation. A constant span stays constant, and neighboring cells share a tangent. */
function spline(knots: readonly number[], points: readonly Vec[]) {
	const slopes = points.map((v, i): Vec => {
		if (i === 0 || i === points.length - 1) return zero;
		const slope = (axis: 0 | 1) => {
			const h0 = knots[i] - knots[i - 1];
			const h1 = knots[i + 1] - knots[i];
			const l = (v[axis] - points[i - 1][axis]) / h0;
			const r = (points[i + 1][axis] - v[axis]) / h1;
			const a = 2 * h1 + h0;
			const b = h1 + 2 * h0;
			return l * r > 0 ? (a + b) / (a / l + b / r) : 0;
		};
		return [slope(0), slope(1)];
	});
	return (t: number): Vec => {
		if (t <= knots[0]) return points[0];
		let i = 0;
		while (t > knots[i + 1] && i + 1 < knots.length - 1) i++;
		if (t >= knots[i + 1]) return points[i + 1];
		const dx = knots[i + 1] - knots[i];
		const u = (t - knots[i]) / dx;
		const u2 = u * u;
		const u3 = u2 * u;
		const a = points[i];
		const b = points[i + 1];
		const m = slopes[i];
		const n = slopes[i + 1];
		const at = (axis: 0 | 1) =>
			(2 * u3 - 3 * u2 + 1) * a[axis] +
			(u3 - 2 * u2 + u) * dx * m[axis] +
			(-2 * u3 + 3 * u2) * b[axis] +
			(u3 - u2) * dx * n[axis];
		return [at(0), at(1)];
	};
}

function buildCurves(stage: StageCage) {
	return stage.left.map((p, i) =>
		spline([-1, 0, 1], [p, zero, stage.right[i]]),
	);
}

const KEY_CURVES = {
	back: {
		parent: buildCurves(CAGES.back.parent),
		child: buildCurves(CAGES.back.child),
	},
	skirt: {
		parent: buildCurves(CAGES.skirt.parent),
		child: buildCurves(CAGES.skirt.child),
	},
};

/** Invert a monotone row of x positions into a continuous column coordinate [0..cols-1]. */
function colCoordAt(
	topX: readonly number[],
	botX: readonly number[],
	t: number,
	x: number,
): number {
	const x0 = topX[0] + (botX[0] - topX[0]) * t;
	if (x <= x0) return 0;
	const last = topX.length - 1;
	const xLast = topX[last] + (botX[last] - topX[last]) * t;
	if (x >= xLast) return last;
	let lo = 0;
	let xLo = x0;
	while (lo + 1 < last) {
		const xNext = topX[lo + 1] + (botX[lo + 1] - topX[lo + 1]) * t;
		if (x <= xNext) return lo + (x - xLo) / (xNext - xLo);
		lo++;
		xLo = xNext;
	}
	return lo + (x - xLo) / (xLast - xLo);
}

function makeStageMapper(
	stage: StageCage,
	curves: readonly ReturnType<typeof spline>[],
	value: number,
	flare = 0,
) {
	const cols = stage.x.length;
	const offsets = curves.map((curve, i): Vec => {
		const [dx, dy] = curve(value);
		const fl = stage.flare?.[i];
		return fl ? [dx + fl[0] * flare, dy + fl[1] * flare] : [dx, dy];
	});
	const horizontal = stage.y.map((_, r) =>
		spline(stage.x, offsets.slice(r * cols, (r + 1) * cols)),
	);
	const vertical = new Map<number, ReturnType<typeof spline>>();
	const { rowX, topX, botX, fanY0, fanY1 } = stage;
	return (x: number, y: number): Vec => {
		if (
			rowX &&
			topX &&
			botX &&
			fanY0 !== undefined &&
			fanY1 !== undefined
		) {
			const t = limit((y - fanY0) / (fanY1 - fanY0), 0, 1);
			const s = colCoordAt(topX, botX, t, x);
			const f = spline(
				stage.y,
				horizontal.map((row) => row(s)),
			);
			const [dx, dy] = f(y);
			return [x + dx, y + dy];
		}
		let f = vertical.get(x);
		if (!f) {
			f = spline(
				stage.y,
				horizontal.map((row) => row(x)),
			);
			vertical.set(x, f);
		}
		const [dx, dy] = f(y);
		return [x + dx, y + dy];
	};
}

const isLock = (id: WarpId): id is LockId =>
	id === "frontLeft" || id === "frontRight";

function makeLockWarp(id: LockId, value: number, flare: number, wave: number) {
	const { nodes, rows, bend } = LOCKS[id];
	const map = bend(value, flare, wave);
	return {
		id,
		value,
		wave,
		flare,
		cols: LOCK_COLS,
		rows,
		fixed: nodes.map((_, i) => i < LOCK_COLS),
		knots: { x: [] as readonly number[], y: [] as readonly number[] },
		points: nodes.map(([x, y]) => map(x, y)),
		map,
	};
}

export function makeWarp(id: WarpId, parameter: number, flare = 0, wave = 0) {
	if (isLock(id))
		return makeLockWarp(
			id,
			limit(parameter, -1, 1),
			limit(flare, -1, 1),
			limit(wave, -1, 1),
		);
	const { parent, child } = CAGES[id];
	const value = limit(parameter, -1, 1);
	const spread = limit(flare, -1, 1);
	const childVal = limit(wave, -1, 1);
	const cols = parent.x.length;
	const rows = parent.y.length;

	// True Live2D hierarchical composition: Child (lower tips/hem) deforms first, then Parent sweeps the whole part!
	const mapChild =
		childVal === 0
			? null
			: makeStageMapper(child, KEY_CURVES[id].child, childVal, 0);
	const mapParent =
		value === 0 && spread === 0
			? null
			: makeStageMapper(parent, KEY_CURVES[id].parent, value, spread);

	const map = (x: number, y: number): Vec => {
		const p1 = mapChild ? mapChild(x, y) : ([x, y] as const);
		return mapParent ? mapParent(p1[0], p1[1]) : p1;
	};

	const fixed = parent.left.map(
		(_, i) =>
			parent.left[i].every((v) => v === 0) &&
			parent.right[i].every((v) => v === 0) &&
			(parent.flare?.[i] ?? zero).every((v) => v === 0) &&
			child.left[i].every((v) => v === 0) &&
			child.right[i].every((v) => v === 0),
	);

	const restPoints = parent.rowX
		? fanGrid(parent.rowX, parent.y, (x, y) => [x, y])
		: grid(parent.x, parent.y, (x, y) => [x, y]);
	const points = restPoints.map(([x, y]) => map(x, y));

	return {
		id,
		value,
		wave: childVal,
		flare: spread,
		cols,
		rows,
		fixed,
		knots: { x: parent.rowX ? [] : parent.x, y: parent.y },
		points,
		map,
	};
}

const smooth = (v: number) => {
	const t = limit(v, 0, 1);
	return t * t * (3 - 2 * t);
};

/** Over how many px the locks' motion fades out into the bangs. */
const FADE = 22;
/**
 * The crown and bangs, over the upper part of both side locks, which go on out from under its lower edge. On a lock it
 * moves as the lock does; from the lock's inner edge towards the bangs that fades out.
 */
export function makeCrownWarp(
	left: ReturnType<typeof makeWarp>,
	right: ReturnType<typeof makeWarp>,
) {
	return (x: number, y: number): Vec => {
		const isLeft = x < 242;
		const edge = isLeft
			? LOCKS.frontLeft.innerAt(y) + 1
			: LOCKS.frontRight.innerAt(y) - 1;
		const w = 1 - smooth((isLeft ? x - edge : edge - x) / FADE);
		if (w === 0) return [x, y];
		const [mx, my] = (isLeft ? left : right).map(x, y);
		if (w === 1) return [mx, my];
		return [x + (mx - x) * w, y + (my - y) * w];
	};
}

export interface WarpView {
	readonly id: WarpId;
	readonly value: number;
	readonly wave: number;
	readonly flare: number;
	readonly cols: number;
	readonly rows: number;
	readonly fixed: readonly boolean[];
	readonly points: readonly Vec[];
}

export function poseWarps(hair: number, skirt: number): WarpValues {
	const front = limit(hair / 28, -1, 1);
	return {
		frontLeft: front,
		frontRight: front,
		back: limit(hair / 30, -1, 1),
		skirt: limit(-skirt / 28, -1, 1) || 0,
	};
}
