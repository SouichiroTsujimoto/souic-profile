// How the avatar answers to being poked, pulled and shaken: springs and what sets them off, without any page.
// Lengths are shares of its square, angles degrees (clockwise), times milliseconds as `performance.now()` tells them.
interface Point {
	readonly x: number;
	readonly y: number;
}

/** Normalized pivot coordinates from the 1024x1024 master part separation. */
export const PIVOTS = {
	foot: [529.0 / 1024, 995.0 / 1024] as const,
	back: [519.0 / 1024, 550.0 / 1024] as const,
	waist: [500.0 / 1024, 606.0 / 1024] as const,
	shoulder: [604.0 / 1024, 472.0 / 1024] as const,
	hand: [640.0 / 1024, 712.0 / 1024] as const,
	neck: [519.0 / 1024, 428.0 / 1024] as const,
};

export type PivotName = keyof typeof PIVOTS;
export type AvatarPivots = Readonly<
	Record<PivotName, readonly [number, number]>
>;
export type SpringName =
	| "press"
	| "torso"
	| "head"
	| "hair"
	| "skirt"
	| "skirtFlare"
	| "arm"
	| "elbow"
	| "bag";
/** Multipliers of the spring's existing stiffness and damping (1 = production defaults). */
export type MotionTuning = Readonly<
	Partial<
		Record<
			SpringName,
			{ readonly stiffness: number; readonly damping: number }
		>
	>
>;

export type Zone = "head" | "face" | "body" | "bag";
export type Eyes = "tracked" | "wide" | "half" | "closed" | "happy";
export type Mouth = "closed" | "open_s" | "open_m" | "smile" | "wavy";

/** What the figure does by itself: the play comes on top. */
export interface Base {
	readonly torso: number;
	readonly head: number;
	/** How far it stands aside, in px. */
	readonly aside: number;
}

export interface Shape {
	/** Upwards is negative. */
	readonly y: number;
	/** How much it is pressed together; pulled long is negative. */
	readonly press: number;
	/** Torso and head angles relative to upright, including the base pose. */
	readonly torso: number;
	readonly head: number;
	/** Loose hair swing from world down (positive clockwise), in degrees. */
	readonly hair: number;
	/** Secondary S-curve tip lag (-1..1) and hop/fall air float (-1..1) for hair warps. */
	readonly hairWave: number;
	readonly hairFloat: number;
	/** Skirt swing from world down, in degrees, secondary hem lag (-1..1), and flare on hops/landings. */
	readonly skirt: number;
	readonly skirtWave: number;
	readonly skirtFlare: number;
	/** Secondary swing of the left arm around the shoulder, in degrees. */
	readonly arm: number;
	readonly elbow: number;
	readonly bag: number;
	/** `undefined`: as it looks by itself. */
	readonly eyes: Eyes | undefined;
	readonly mouth: Mouth | undefined;
	/** Whether its eyes may follow the pointer. */
	readonly watches: boolean;
}

/** How long each reaction takes, in s. */
const LIFE = {
	head: 1.7,
	face: 1.25,
	body: 0.95,
	bag: 1.7,
	boing: 0.3,
	surprise: 1.05,
	dizzy: 3.1,
} as const;
type Reaction = keyof typeof LIFE;

/** Presses closer together than this go on from one another. */
const TOGETHER = 700;
/** Which press in a row startles it, and which makes it dizzy. */
const STARTLED = 3;
const DIZZY = 5;
/** Let go, it swings on this long. */
const LOOSE = 1400;
const GRAVITY = 3.5;
const HEAD_FOLLOWS_TORSO = 0.45;
const MAX_HAIR_SWING = 24;
/** Tuned by eye in the motion inspector: 2.15 times the 5.1 it was first tried with. */
const HAIR_DAMPING = 5.1 * 2.15;
const MAX_HEM_SWING = 24;
/** Shaken: this many turns, each this wide and this soon after the one before. */
const TURNS = 5;
const TURN = 0.09;
const TURN_WITHIN = 450;

const { sin, PI } = Math;
const clamp = (v: number, lo: number, hi: number) =>
	Math.max(lo, Math.min(hi, v));
/** Gives way less the further it is pulled, up to `max`. */
const rubber = (v: number, max: number) => max * Math.tanh(v / max);
const degrees = (rad: number) => (rad * 180) / PI;

class Spring {
	at = 0;
	speed = 0;
	stiffness = 1;
	damping = 1;
	step(
		goal: number,
		stiff: number,
		damp: number,
		dt: number,
		limit = Number.POSITIVE_INFINITY,
	) {
		this.speed +=
			((goal - this.at) * (stiff * this.stiffness) -
				this.speed * (damp * this.damping)) *
			dt;
		const next = this.at + this.speed * dt;
		if (next > limit) {
			this.at = limit;
			if (this.speed > 0) this.speed = 0;
		} else if (next < -limit) {
			this.at = -limit;
			if (this.speed < 0) this.speed = 0;
		} else {
			this.at = next;
		}
	}
}

interface Pull {
	readonly zone: Zone;
	readonly from: Point;
	press: number;
	torso: number;
	bag: number;
	/** Where it last turned round, and which way it goes. */
	turnedAt: number;
	way: number;
	turns: number;
	turnedWhen: number;
	mood: "hold" | "up" | "down" | "lean" | "bag" | "shake";
}

export class AvatarPlay {
	/** Only its face answers (reduced motion). */
	calm = false;
	pivots: AvatarPivots = PIVOTS;
	#act: { readonly kind: Reaction; readonly at: number } | undefined;
	#held: { readonly zone: Zone; readonly from: Point } | undefined;
	#pull: Pull | undefined;
	#taps = 0;
	#tappedAt = Number.NEGATIVE_INFINITY;
	#loosenedAt = Number.NEGATIVE_INFINITY;
	#side = 1;
	// The springs keep their speed from one reaction to the next, so that a press never cuts a motion off.
	#y = 0;
	#fall = 0;
	#lastBase: Base | undefined;
	#lastTorsoSpeed = 0;
	#lastHeadSpeed = 0;
	#lastHairSpeed = 0;
	#lastSkirtSpeed = 0;
	#hasSpeedHistory = false;
	readonly #press = new Spring();
	readonly #torso = new Spring();
	readonly #head = new Spring();
	readonly #hair = new Spring();
	readonly #hairWave = new Spring();
	readonly #hairFloat = new Spring();
	readonly #skirt = new Spring();
	readonly #skirtWave = new Spring();
	readonly #skirtFlare = new Spring();
	readonly #arm = new Spring();
	readonly #elbow = new Spring();
	readonly #bag = new Spring();

	/** Optional inspector settings; leaving them undefined preserves the normal motion. */
	set tuning(tuning: MotionTuning | undefined) {
		const springs = {
			press: this.#press,
			torso: this.#torso,
			head: this.#head,
			hair: this.#hair,
			skirt: this.#skirt,
			skirtFlare: this.#skirtFlare,
			arm: this.#arm,
			elbow: this.#elbow,
			bag: this.#bag,
		};
		for (const name of Object.keys(springs) as SpringName[]) {
			springs[name].stiffness = tuning?.[name]?.stiffness ?? 1;
			springs[name].damping = tuning?.[name]?.damping ?? 1;
		}
	}

	/** The reaction under way or how it is held, for tests. */
	get doing(): string | undefined {
		return this.#pull?.mood ?? this.#act?.kind;
	}

	get draggedZone(): Zone | undefined {
		return this.#pull?.zone;
	}

	/** The pointer goes down on it. */
	hold(zone: Zone, from: Point) {
		this.#held = { zone, from };
	}

	/** The held pointer has gone far enough to be a pull. */
	pull(to: Point, now: number) {
		const held = this.#held;
		if (held === undefined) return;
		if (this.#pull === undefined) {
			this.#pull = {
				...held,
				press: 0,
				torso: 0,
				bag: 0,
				turnedAt: held.from.x,
				way: 0,
				turns: 0,
				turnedWhen: now,
				mood: "hold",
			};
			this.#act = undefined;
			this.#taps = 0;
		}
		const pull = this.#pull;
		const { zone, from } = pull;
		const dx = to.x - from.x;
		const dy = to.y - from.y;

		const way = Math.sign(to.x - pull.turnedAt);
		if (Math.abs(to.x - pull.turnedAt) > TURN) {
			if (pull.way !== 0 && way !== pull.way) {
				pull.turns =
					now - pull.turnedWhen < TURN_WITHIN ? pull.turns + 1 : 1;
				pull.turnedWhen = now;
			}
			pull.way = way;
			pull.turnedAt = to.x;
		}
		if (now - pull.turnedWhen > 2 * TURN_WITHIN) pull.turns = 0;

		if (zone === "bag") {
			const [hx, hy] = this.pivots.hand;
			const turn = degrees(
				Math.atan2(to.y - hy, to.x - hx) -
					Math.atan2(from.y - hy, from.x - hx),
			);
			pull.bag = rubber(
				turn > 180 ? turn - 360 : turn < -180 ? turn + 360 : turn,
				80,
			);
			pull.torso = rubber(dx * 14, 5);
			pull.mood = "bag";
		} else {
			const [, foot] = this.pivots.foot;
			// Pulled long only what is below the neck gives way, pressed together all of it does.
			const above = Math.max(
				0.3,
				foot - Math.max(from.y, this.pivots.neck[1]),
			);
			pull.press =
				dy < 0
					? rubber(dy / above, 0.34)
					: rubber(dy / Math.max(0.3, foot - from.y), 0.24);
			pull.torso = rubber(
				degrees(Math.atan2(dx, Math.max(0.4, foot - from.y))),
				24,
			);
			const leans =
				Math.abs(pull.torso) > 3 &&
				Math.abs(pull.torso) > Math.abs(pull.press) * 90;
			pull.mood = leans
				? "lean"
				: pull.press < -0.07
					? "up"
					: pull.press > 0.06
						? "down"
						: "hold";
		}
		if (pull.turns >= TURNS) pull.mood = "shake";
	}

	/** The pointer is let go: a press where it did not pull. */
	release(now: number) {
		const held = this.#held;
		const pull = this.#pull;
		this.#held = undefined;
		this.#pull = undefined;
		if (pull !== undefined) {
			this.#loosenedAt = now;
			this.#act = {
				kind:
					pull.mood === "shake"
						? "dizzy"
						: pull.zone === "bag"
							? "bag"
							: "boing",
				at: now,
			};
			// Pressed together, it jumps off like a spring.
			if (!this.calm && pull.mood !== "shake" && pull.press > 0.07)
				this.#hop(0.35 + pull.press * 2);
		} else if (held !== undefined) this.tap(held.zone, now);
	}

	/** The hold ends without having meant anything. */
	cancel(now: number) {
		if (this.#pull !== undefined) this.#loosenedAt = now;
		this.#held = undefined;
		this.#pull = undefined;
	}

	tap(zone: Zone, now: number) {
		this.#expire(now);
		this.#taps =
			now - this.#tappedAt < TOGETHER || this.#act?.kind === "dizzy"
				? this.#taps + 1
				: 1;
		this.#tappedAt = now;
		const dizzy = this.#taps >= DIZZY || this.#act?.kind === "dizzy";
		this.#react(
			dizzy ? "dizzy" : this.#taps >= STARTLED ? "surprise" : zone,
			now,
		);
	}

	#hop(speed: number) {
		if (this.#y > -0.06) this.#fall = -speed;
		this.#press.speed -= 1.5;
	}

	#react(kind: Reaction, now: number) {
		// Made dizzier, it goes on swaying from where it is.
		const at =
			kind === "dizzy" && this.#act?.kind === "dizzy"
				? Math.max(this.#act.at, now - 300)
				: now;
		this.#act = { kind, at };
		if (this.calm) return;
		this.#side = -this.#side;
		const side = this.#side;
		if (kind === "body") {
			this.#hop(0.56);
			this.#torso.speed += side * 14;
			this.#skirt.speed += side * 42;
			this.#skirtWave.speed -= side * 2.2;
		} else if (kind === "face") {
			this.#head.speed -= 90;
			this.#torso.speed -= 22;
			this.#press.speed -= 0.4;
			this.#hairWave.speed += 2.4;
		} else if (kind === "head") this.#press.speed += 0.45;
		else if (kind === "bag") {
			this.#bag.speed += side * 195;
			this.#torso.speed += side * 8;
		} else if (kind === "surprise") {
			this.#hop(0.76);
			this.#torso.speed += side * 42;
			this.#head.speed -= side * 110;
			this.#bag.speed -= side * 130;
			this.#skirt.speed += side * 90;
			this.#hairWave.speed += side * 3.0;
			this.#skirtWave.speed -= side * 3.6;
		} else if (kind === "dizzy") {
			this.#torso.speed += side * 30;
			this.#head.speed += side * 70;
			this.#bag.speed -= side * 85;
			this.#skirt.speed += side * 70;
			this.#hairWave.speed -= side * 2.4;
		}
	}

	#expire(now: number) {
		if (
			this.#act === undefined ||
			now - this.#act.at <= LIFE[this.#act.kind] * 1000
		)
			return;
		if (this.#act.kind === "dizzy") this.#taps = 0;
		this.#act = undefined;
	}

	/** `seconds` further on, which end at `now`. */
	step(seconds: number, now: number, base: Base): Shape {
		this.#expire(now);
		const t = now / 1000;
		const kind = this.#act?.kind;
		const age = this.#act === undefined ? 0 : (now - this.#act.at) / 1000;
		const pull = this.#pull;
		const moves = this.calm ? 0 : 1;
		let torso = 0;
		let head = base.head;
		let bag = 0;
		let eyes: Eyes | undefined;
		let mouth: Mouth | undefined;

		if (kind === "body") {
			eyes = "happy";
			mouth = "smile";
		} else if (kind === "head") {
			const share =
				moves *
				Math.min(1, age * 4) *
				clamp((LIFE.head - age) * 3, 0, 1);
			head = sin(age * PI * 2.3) * 6.5 * share;
			torso = sin(age * PI * 2.3 - 0.5) * 1.3 * share;
			eyes = "closed";
			mouth = "closed";
		} else if (kind === "face") {
			mouth = "closed";
			if (age < 0.5) {
				head = -7 * moves;
				eyes = "wide";
				mouth = "open_s";
			} else {
				const blink = age < 1.1 ? (age - 0.5) % 0.3 : 1;
				eyes =
					blink < 0.04
						? "half"
						: blink < 0.12
							? "closed"
							: blink < 0.16
								? "half"
								: "tracked";
			}
		} else if (kind === "bag") {
			head = 4.5 * moves;
			if (age < 0.5) mouth = "open_s";
		} else if (kind === "boing") {
			eyes = "wide";
			mouth = "open_s";
		} else if (kind === "surprise") {
			eyes = "wide";
			mouth = "open_m";
		} else if (kind === "dizzy" && age < 2.85) {
			eyes = "closed";
			if (age < 2.3) {
				const share = moves * Math.min(1, age * 3);
				torso = sin(age * 5.4) * 4.2 * share;
				head = sin(age * 5.4 - 1) * 8 * share;
				bag = sin(age * 5.4 - 2) * 9 * share;
				mouth = "wavy";
			} else {
				// Shakes it off.
				head = sin((age - 2.3) * PI * 7.4) * 15 * moves;
				mouth = "closed";
			}
		}

		if (pull !== undefined) {
			if (moves === 1) {
				torso = pull.torso;
				head =
					pull.zone === "bag"
						? 4
						: pull.torso * (pull.zone === "body" ? -0.55 : 0.45);
			}
			if (pull.mood === "shake" || pull.mood === "down") {
				eyes = "closed";
				mouth = "wavy";
			} else if (pull.mood === "up" || pull.mood === "lean") {
				eyes = "wide";
				mouth = pull.mood === "up" ? "open_m" : "open_s";
			} else if (pull.mood === "bag") mouth = "open_s";
		}

		const loose = pull === undefined && now - this.#loosenedAt < LOOSE;
		const playing = pull !== undefined || kind !== undefined || loose;
		const press =
			moves === 0
				? 0
				: (pull?.press ?? (this.#held === undefined ? 0 : 0.055));
		const last = this.#lastBase ?? base;
		this.#lastBase = base;
		const frame = Math.max(seconds, 1 / 240);
		const baseTorsoSpeed = (base.torso - last.torso) / frame;
		const asideSpeed = (base.aside - last.aside) / frame;
		const parts = 4;
		const dt = seconds / parts;
		for (let i = 0; i < parts; i++) {
			// Up in the air it falls; landing presses it together.
			if (this.#y < 0 || this.#fall < 0) {
				this.#fall += GRAVITY * dt;
				this.#y += this.#fall * dt;
				if (this.#y >= 0) {
					this.#press.speed += this.#fall * 2.6;
					this.#y = 0;
					this.#fall = 0;
				}
			}
			this.#press.step(
				press,
				pull ? 900 : 330,
				pull ? 46 : loose ? 9 : 17,
				dt,
				0.4,
			);
			// Snappy direct-feel cursor tracking during pull (arrives in ~85ms instead of 250ms) so fast drags feel instant and generate real inertia!
			this.#torso.step(
				torso,
				pull ? 920 : 110,
				pull ? 50 : loose ? 5.5 : 11,
				dt,
				36,
			);
			this.#head.step(
				head,
				kind === "dizzy" && age > 2.3 ? 260 : pull ? 520 : 145,
				pull ? 36 : 16,
				dt,
				22,
			);
			const whole = base.torso + this.#torso.at;
			const torsoSpeed = baseTorsoSpeed + this.#torso.speed;
			const headSpeed =
				torsoSpeed * HEAD_FOLLOWS_TORSO + this.#head.speed;
			// True pendulum physics: inject pivot acceleration directly into angular velocity on the same substep (0ms lag).
			// Tuned so hair/skirt trail crisply without freezing against the head, then overshoot past vertical on stop!
			const dTorsoSpeed = this.#hasSpeedHistory
				? clamp(torsoSpeed - this.#lastTorsoSpeed, -280, 280)
				: 0;
			const dHeadSpeed = this.#hasSpeedHistory
				? clamp(headSpeed - this.#lastHeadSpeed, -280, 280)
				: 0;
			this.#lastTorsoSpeed = torsoSpeed;
			this.#lastHeadSpeed = headSpeed;
			this.#hasSpeedHistory = true;
			if (!this.calm) {
				this.#hair.speed += dHeadSpeed * 0.34 + dTorsoSpeed * 0.16;
				this.#skirt.speed += dTorsoSpeed * 0.56;
			}
			const hairDrag = this.calm
				? 0
				: clamp(asideSpeed * 0.025, -MAX_HAIR_SWING, MAX_HAIR_SWING);
			const hemDrag = this.calm
				? 0
				: clamp(asideSpeed * 0.04, -MAX_HEM_SWING, MAX_HEM_SWING);
			this.#hair.step(hairDrag, 84, HAIR_DAMPING, dt, MAX_HAIR_SWING);
			// Lighter, airier pleated skirt flutter (low damping so it ripples gently and settles cleanly)
			this.#skirt.step(hemDrag, 84, 5.2, dt, MAX_HEM_SWING);
			// Live2D 2-stage coupled double pendulum (Child deformer):
			// Distinctly slower natural frequency (stiff=32/36 vs 84) and lighter damping (2.6/2.8)
			// so tips & skirt hem visibly whip into S-curves and linger 2-3 silky cycles ("ゆらゆら").
			const dHairSpeed = this.#hasSpeedHistory
				? clamp(this.#hair.speed - this.#lastHairSpeed, -280, 280)
				: 0;
			const dSkirtSpeed = this.#hasSpeedHistory
				? clamp(this.#skirt.speed - this.#lastSkirtSpeed, -280, 280)
				: 0;
			this.#lastHairSpeed = this.#hair.speed;
			this.#lastSkirtSpeed = this.#skirt.speed;
			if (!this.calm) {
				this.#hairWave.speed += dHairSpeed * 0.088 - dHeadSpeed * 0.02;
				this.#skirtWave.speed +=
					dSkirtSpeed * 0.085 - dTorsoSpeed * 0.02;
			}
			// Gentle position coupling to Parent so Child naturally trails into a C-curve then whips into an S-curve on reversal
			const hairChildGoal = this.calm
				? 0
				: clamp(-this.#hair.at / 22, -0.6, 0.6);
			const skirtChildGoal = this.calm
				? 0
				: clamp(-this.#skirt.at / 22, -0.6, 0.6);
			this.#hairWave.step(hairChildGoal, 32, 2.6, dt, 0.98);
			this.#skirtWave.step(skirtChildGoal, 36, 2.8, dt, 0.98);
			// Hop/fall air buoyancy for hair tips & skirt bell flare (vertical hops/landings ONLY — never flare sideways on lateral leans!)
			const hairFloatGoal = this.calm
				? 0
				: clamp(
						-this.#y * 1.15 +
							Math.max(0, this.#fall) * 0.28 +
							Math.max(0, this.#press.at) * 0.25,
						-0.25,
						1,
					);
			this.#hairFloat.step(hairFloatGoal, 115, 11.5, dt, 1);
			const flareGoal = this.calm
				? 0
				: clamp(
						-this.#y * 0.82 +
							Math.max(0, this.#fall) * 0.1 -
							Math.min(0, this.#fall) * 0.05 +
							Math.max(0, this.#press.at) * 0.15,
						-0.04,
						0.14,
					);
			this.#skirtFlare.step(flareGoal, 125, 11.5, dt, 0.14);
			if (pull?.zone === "bag" && moves === 1)
				this.#bag.step(pull.bag, 320, 32, dt, 85);
			else {
				const hangs =
					-whole * 0.9 - base.aside * 0.25 + sin(t * 1.5 + 0.6) * 0.9;
				const goal = playing
					? hangs + bag - this.#y * 65
					: clamp(hangs, -6, 6);
				// Slower, weightier school-bag swing without jittery bounce
				this.#bag.step(
					goal,
					22,
					kind === "bag" ? 3.2 : playing ? 5.2 : 6.2,
					dt,
					85,
				);
			}
			// Bag-holding left arm: because the upper arm is pinned down to the elbow (y=291),
			// keep both arm and elbow >= 0 so the elbow never hyperextends outward past default 0 deg!
			const armGoal = this.calm
				? 0
				: clamp(
						-whole * 0.25 +
							this.#bag.at * 0.14 -
							this.#y * 28 +
							sin(t * 1.6 + 0.3) * 0.7,
						0,
						14,
					);
			this.#arm.step(armGoal, 85, 14, dt, 16);
			if (this.#arm.at < 0) {
				this.#arm.at = 0;
				if (this.#arm.speed < 0) this.#arm.speed = 0;
			}
			const flex = this.calm
				? 0
				: clamp(
						Math.abs(this.#bag.at) * 0.085 -
							this.#arm.speed * 0.09 -
							this.#y * 23,
						0,
						14,
					);
			this.#elbow.step(flex, 88, 15, dt, 14);
			if (this.#elbow.at < 0) {
				this.#elbow.at = 0;
				if (this.#elbow.speed < 0) this.#elbow.speed = 0;
			}
		}
		const whole = base.torso + this.#torso.at;
		return {
			y: this.#y,
			press: this.#press.at,
			torso: whole,
			head: whole * HEAD_FOLLOWS_TORSO + this.#head.at,
			hair: this.calm ? 0 : this.#hair.at,
			hairWave: this.calm ? 0 : this.#hairWave.at,
			hairFloat: this.calm ? 0 : this.#hairFloat.at,
			skirt: this.calm ? 0 : this.#skirt.at,
			skirtWave: this.calm ? 0 : this.#skirtWave.at,
			skirtFlare: this.calm ? 0 : this.#skirtFlare.at,
			arm: this.calm ? 0 : this.#arm.at,
			elbow: this.calm ? 0 : this.#elbow.at,
			bag: this.#bag.at,
			eyes,
			mouth,
			watches:
				pull?.zone !== "bag" &&
				kind !== "bag" &&
				kind !== "face" &&
				kind !== "surprise",
		};
	}
}
