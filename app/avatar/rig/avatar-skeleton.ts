import { SLEEVE_ELBOW } from "./avatar-cloth";
import {
	ConstraintChain,
	type Vec,
	boneMap,
	distance,
	limit,
	mix,
	softenLimb,
	solveLimb,
} from "./avatar-physics";

const RAD = Math.PI / 180;
const ease = (v: number) => {
	const t = limit(v, 0, 1);
	return t * t * (3 - 2 * t);
};
export type Skin = (x: number, y: number) => Vec;
export type BoneView = {
	readonly id: string;
	readonly label: string;
	readonly group: "body" | "gear";
	readonly mode: "fk" | "ik" | "physics";
	readonly from: Vec;
	readonly to: Vec;
};
const identity: Skin = (x, y) => [x, y];

/** The bag stays rigid and retains a slow, weighty pendulum without high-frequency jitter. */
export class BagRig {
	readonly #chain = new ConstraintChain(
		[
			[0, 0],
			[16, 67],
		],
		{ carry: 0.45, tilt: 0.58, drag: 5.6 },
	);
	step(
		dt: number,
		grip: Vec,
		authoredAngle: number,
		simulate: boolean,
		tuning?: { stiffness: number; damping: number },
	) {
		const a = authoredAngle * RAD;
		const target: readonly Vec[] = [
			grip,
			[
				grip[0] + 16 * Math.cos(a) - 67 * Math.sin(a),
				grip[1] + 67 * Math.cos(a) + 16 * Math.sin(a),
			],
		];
		const stiff = (tuning?.stiffness ?? 1) * 0.28;
		return simulate
			? this.#chain.step(dt, target, stiff, tuning?.damping)
			: this.#chain.reset(target);
	}
}

const LEG_R = [
	[224, 337],
	[226, 394],
	[224, 452],
	[225, 485],
] as const;
const LEG_L = [
	[269, 337],
	[285, 391],
	[305, 452],
	[308, 485],
] as const;
const ARM_R = [
	[215, 232],
	[190, 281],
	[212, 263],
	[223, 252],
] as const;
const SPINE = [
	[250, 326],
	[251, 287],
	[249, 249],
	[256, 214],
] as const;
const CRANIUM = [
	[256, 214],
	[245, 142],
	[249, 43],
] as const;
export const BODY_SOURCE = [172, 189, 336, 503] as const;
/** Taller than the artboard: seen from a leaning torso, a foot that stays on the ground lies below its lower edge. */
export const BODY_HEIGHT = 560;
export const BODY_OUTPUT = [95, 185, 411, BODY_HEIGHT] as const;

/**
 * A leg whose shoe stays where it stands on the ground, upright, whatever the torso does: the leg between hip and
 * ankle is stretched, pressed together or slanted to reach it.
 */
function groundedLeg(
	rest: typeof LEG_R | typeof LEG_L,
	torso: Skin,
	local: Skin,
) {
	const [a, b, c, d] = rest;
	const hip = torso(a[0], a[1]);
	const dx = hip[0] - a[0];
	const dy = hip[1] - a[1];
	/** How much of the hip's way a height goes along with: all at the hip, none from the ankle on, without a kink there. */
	const share = (y: number) => {
		const t = limit((y - a[1]) / (c[1] - a[1]), 0, 1);
		return 1 - (t * 0.6 + ease(t) * 0.4);
	};
	const world: Skin = (x, y) => [x + dx * share(y), y + dy * share(y)];
	const map: Skin = (x, y) =>
		local(...mix(torso(x, y), world(x, y), ease((y - a[1] + 12) / 24)));
	return {
		points: [hip, world(b[0], b[1]), world(c[0], c[1]), world(d[0], d[1])],
		map,
	};
}

/** Legs use FK in the air and two-bone IK for reachable ground contacts. Upper body and the strapped arm use FK. */
export function humanoidRig(
	torso: Skin,
	local: Skin,
	head: Skin,
	sleeve: Skin,
	shoulder: Vec,
	hand: Vec,
	planted: number,
	/** Both soles stay on the ground at all times, and the legs give way. */
	grounded = false,
) {
	const legs = [LEG_R, LEG_L].map((rest) => {
		if (grounded) return groundedLeg(rest, torso, local);
		const [a, b, c, d] = rest;
		const [hip, knee, ankle] = rest.map(([x, y]) => torso(x, y));
		if (planted === 0)
			return { points: rest.map(([x, y]) => torso(x, y)), map: identity };
		const bend =
			(b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
				? -1
				: 1;
		// Correct a few pixels vertically once a specific sole reaches the floor. Never snap to a fixed foot X.
		const sole = torso(d[0], 497);
		const fkFoot = torso(d[0], d[1]);
		const target: Vec = [
			ankle[0],
			ankle[1] + limit(497 - sole[1], -2.5, 2.5) * planted,
		];
		const ik = solveLimb(
			hip,
			target,
			distance(hip, knee),
			distance(knee, ankle),
			bend,
		);
		const solved = softenLimb([hip, knee, ankle], ik, 2.4 * RAD * planted);
		const foot: Vec = [
			fkFoot[0] + solved[2][0] - ankle[0],
			fkFoot[1] + solved[2][1] - ankle[1],
		];
		const points = [...solved, foot];
		const rel = points.map((p) => local(...p));
		const upper = boneMap(a, b, rel[0], rel[1]);
		const shin = boneMap(b, c, rel[1], rel[2]);
		const shoe = boneMap(c, d, rel[2], rel[3]);
		const map: Skin = (x, y) =>
			mix(
				[x, y],
				mix(
					mix(upper(x, y), shin(x, y), ease((y - b[1] + 9) / 18)),
					shoe(x, y),
					ease((y - c[1] + 8) / 16),
				),
				ease((y - a[1] + 12) / 24),
			);
		return { points, map };
	});
	const body: Skin = (x, y) =>
		y < 325
			? [x, y]
			: mix(legs[0].map(x, y), legs[1].map(x, y), ease((x - 242) / 12));
	const anatomy: BoneView[] = [];
	const edge = (
		id: string,
		label: string,
		from: Vec,
		to: Vec,
		mode: BoneView["mode"] = "fk",
	) => anatomy.push({ id, label, from, to, group: "body", mode });
	const [pelvis, waist, chest, neck] = SPINE.map(([x, y]) => torso(x, y));
	const [headBase, skull, crown] = CRANIUM.map(([x, y]) => head(x, y));
	edge("lumbar", "腰椎", pelvis, waist);
	edge("thoracic", "胸椎", waist, chest);
	edge("cervical", "頸椎", chest, neck);
	edge("headMount", "首・頭の接合", neck, headBase);
	edge("skull", "頭蓋", headBase, skull);
	edge("crown", "頭頂", skull, crown);
	const arms = [
		ARM_R.map(([x, y]) => torso(x, y)),
		[
			torso(...shoulder),
			torso(...sleeve(...SLEEVE_ELBOW)),
			torso(...sleeve(317, 335)),
			torso(...sleeve(...hand)),
		],
	];
	for (const [i, name] of ["右", "左"].entries()) {
		const [s, e, w, h] = arms[i];
		edge(`clavicle${i}`, `${name}鎖骨`, chest, s);
		edge(`humerus${i}`, `${name}上腕`, s, e);
		edge(`forearm${i}`, `${name}前腕`, e, w);
		edge(`hand${i}`, `${name}手`, w, h);
		const [hip, knee, ankle, toe] = legs[i].points;
		edge(`ilium${i}`, `${name}骨盤`, pelvis, hip);
		edge(
			`femur${i}`,
			`${name}大腿`,
			hip,
			knee,
			grounded || planted > 0.001 ? "ik" : "fk",
		);
		edge(
			`shin${i}`,
			`${name}下腿`,
			knee,
			ankle,
			grounded || planted > 0.001 ? "ik" : "fk",
		);
		edge(
			`foot${i}`,
			`${name}足`,
			ankle,
			toe,
			grounded || planted > 0.001 ? "ik" : "fk",
		);
	}
	return { body, anatomy };
}
