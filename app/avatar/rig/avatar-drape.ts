// The skirt lies on the thighs: swinging in towards a leg its side comes to rest just outside it, and its pleats close up
// there, while the other side swings on. Everything here is in the torso's px, as the skirt and the legs are drawn.
import { type Vec, limit } from "./avatar-physics";
import { makeWarp } from "./avatar-warp";

type Skin = (x: number, y: number) => Vec;
/** From the art: at this height, how far aside the thighs and the skirt reach, each with its outline. */
const SIDES: readonly {
	readonly y: number;
	readonly leg: Vec;
	readonly skirt: Vec;
}[] = [
	{ y: 308, leg: [210, 291], skirt: [210, 291] },
	{ y: 316, leg: [207, 291], skirt: [203, 293] },
	{ y: 324, leg: [206, 291], skirt: [198, 297] },
	{ y: 332, leg: [204, 293], skirt: [192, 300] },
	{ y: 340, leg: [204, 295], skirt: [187, 304] },
	{ y: 348, leg: [205, 296], skirt: [183, 308] },
	{ y: 356, leg: [205, 297], skirt: [181, 310] },
	{ y: 364, leg: [206, 299], skirt: [179, 312] },
	{ y: 372, leg: [207, 300], skirt: [177, 314] },
];
/** How much of the thigh's outline stays covered, and from how far off the skirt slows down. */
const CLEAR = 3;
const SOFT = 3;
/** The share of the skirt's width, from the far side, that does not close up. */
const LOOSE = 0.15;
const REST = makeWarp("skirt", 0).points;

/** The value at `y` of a line given by points in the order of their height, going on straight beyond its ends. */
function along(points: readonly Vec[], y: number): number {
	let i = 1;
	while (i < points.length - 1 && points[i][1] < y) i++;
	const [ax, ay] = points[i - 1];
	const [bx, by] = points[i];
	return ax + ((bx - ax) * (y - ay)) / Math.max(1e-6, by - ay);
}
const rest = [0, 1].map((side) => ({
	leg: SIDES.map(({ y, leg }): Vec => [leg[side], y]),
	skirt: SIDES.map(({ y, skirt }): Vec => [skirt[side], y]),
}));

/** The outer sides of both thighs as the legs stand now, to the half px. */
export type Thighs = readonly (readonly Vec[])[];
export function thighs(body: Skin): Thighs {
	return rest.map(({ leg }) =>
		leg.map(([x, y]): Vec => {
			const [px, py] = body(x, y);
			return [Math.round(px * 2) / 2, Math.round(py * 2) / 2];
		}),
	);
}

export function drapeSkirt(
	warp: ReturnType<typeof makeWarp>,
	legs: Thighs,
): ReturnType<typeof makeWarp> {
	const known = new Map<number, Vec>();
	/** How far each side of the skirt is pushed out at the height `y` of the drawn skirt. */
	const pushes = (y: number): Vec => {
		const old = known.get(y);
		if (old) return old;
		const push = [0, 1].map((side) => {
			const out = side === 0 ? -1 : 1;
			const edge = along(rest[side].skirt, y);
			const room = Math.max(0, out * (edge - along(rest[side].leg, y)));
			const clear = Math.min(CLEAR, room / 2);
			const soft = Math.min(SOFT, room - clear);
			const [ex, ey] = warp.map(edge, y);
			// How far in from where it may lie at the least.
			const inside = clear - out * (ex - along(legs[side], ey));
			if (inside <= -soft) return 0;
			return (
				out *
				(inside >= soft ? inside : (inside + soft) ** 2 / (4 * soft))
			);
		});
		const found: Vec = [push[0], push[1]];
		known.set(y, found);
		return found;
	};
	const map: Skin = (x, y) => {
		const p = warp.map(x, y);
		if (y <= SIDES[0].y) return p;
		const [left, right] = pushes(y);
		if (left === 0 && right === 0) return p;
		const from = along(rest[0].skirt, y);
		const to = along(rest[1].skirt, y);
		const share = limit((x - from) / (to - from), 0, 1);
		const near = (v: number) =>
			limit((v - LOOSE) / (1 - LOOSE), 0, 1) ** 1.3;
		return [p[0] + left * near(1 - share) + right * near(share), p[1]];
	};
	return { ...warp, map, points: REST.map(([x, y]) => map(x, y)) };
}
