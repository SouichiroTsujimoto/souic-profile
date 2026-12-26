// 2D Forward Kinematics (FK) Skeleton + 3-Layer Masked Iris Chibi Avatar Rig.
// Preserves all user-approved physics, pivots, expressions, and strict inline display toggling.
// Pressing, pulling and shaking it is `avatar-play.ts`; here it is drawn and gets the pointer.
import {
	type PointerEvent as ReactPointerEvent,
	useEffect,
	useRef,
	useState,
} from "react";
import { AVATAR_ASSETS } from "./avatar-assets";
import {
	CLOTH_SIZE,
	SKIRT_OUTPUT,
	SKIRT_SOURCE,
	SLEEVE_OUTPUT,
	SLEEVE_SOURCE,
	clothPainter,
	localHangAngle,
	sleeveSkin,
} from "./avatar-cloth";
import { drapeSkirt, thighs } from "./avatar-drape";
import type { AvatarInspection, AvatarPose } from "./avatar-inspection";
import { LandingContact, type Vec } from "./avatar-physics";
import {
	AvatarPlay,
	type Eyes,
	type Mouth,
	PIVOTS,
	type Zone,
} from "./avatar-play";
import styles from "./avatar-rig.module.css";
import {
	BODY_HEIGHT,
	BODY_OUTPUT,
	BODY_SOURCE,
	BagRig,
	humanoidRig,
} from "./avatar-skeleton";
import {
	NEUTRAL_WARP,
	makeCrownWarp,
	makeWarp,
	poseWarps,
} from "./avatar-warp";

export type AvatarState =
	| "idle"
	| "thinking"
	| "working"
	| "talking"
	| "done"
	| "error";

export interface AvatarRigProps {
	readonly state: AvatarState;
	/** What it does when pressed, for those who don't see it. */
	readonly label: string;
	/** When what it shows came: with a later one it smiles or shivers again. */
	readonly newsAt?: number | undefined;
	/** Rendered square size in px (default 340). */
	readonly size?: number;
	/** Enables subtle mouse/pointer eye & head tracking (default true). */
	readonly gazeTracking?: boolean;
	/** Keeps both soles on the ground at all times, the legs stretching to them (default false). */
	readonly plantedFeet?: boolean;
	/** Optional development-only inspection and pose overrides. */
	readonly inspection?: AvatarInspection;
}

/** Where it can be taken hold of, in per cent of its square; the later lie over the earlier. */
const ZONES: readonly (readonly [
	Zone,
	{ left: string; top: string; width: string; height: string },
])[] = [
	["head", { left: "29%", top: "4%", width: "39%", height: "37.5%" }],
	["body", { left: "26%", top: "41.5%", width: "47%", height: "56.5%" }],
	["face", { left: "34%", top: "24%", width: "29%", height: "17.5%" }],
	["bag", { left: "57%", top: "69%", width: "16%", height: "19%" }],
];

/** From how far on a press is a pull, in px. */
const PULL_FROM = 5;
/** How long it smiles at news, in s, and how long its joy takes to settle after that. */
const SMILE = 0.8;
const SETTLE = 0.5;

/** The hair is drawn on the same artboard as the clothes. */
const HAIR_SIZE = CLOTH_SIZE;

type Mat2D = readonly [number, number, number, number, number, number];
const DEG = Math.PI / 180;

function mul(A: Mat2D, B: Mat2D): Mat2D {
	return [
		A[0] * B[0] + A[2] * B[1],
		A[1] * B[0] + A[3] * B[1],
		A[0] * B[2] + A[2] * B[3],
		A[1] * B[2] + A[3] * B[3],
		A[0] * B[4] + A[2] * B[5] + A[4],
		A[1] * B[4] + A[3] * B[5] + A[5],
	];
}

function mTranslate(x: number, y: number): Mat2D {
	return [1, 0, 0, 1, x, y];
}

function mRotate(deg: number): Mat2D {
	const r = deg * DEG;
	const c = Math.cos(r);
	const s = Math.sin(r);
	return [c, s, -s, c, 0, 0];
}

function mScale(sx: number, sy: number): Mat2D {
	return [sx, 0, 0, sy, 0, 0];
}

function applyPt(M: Mat2D, x: number, y: number): readonly [number, number] {
	return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
}

function artTransform(matrix: Mat2D, size: number) {
	const k = size / CLOTH_SIZE;
	const [a, b, c, d, tx, ty] = matrix;
	const det = a * d - b * c;
	return {
		world: (x: number, y: number): Vec => [
			a * x + c * y + tx / k,
			b * x + d * y + ty / k,
		],
		local: (x: number, y: number): Vec => {
			const dx = x - tx / k;
			const dy = y - ty / k;
			return [(d * dx - c * dy) / det, (a * dy - b * dx) / det];
		},
	};
}

function around(px: number, py: number, M: Mat2D): Mat2D {
	return mul(mul(mTranslate(px, py), M), mTranslate(-px, -py));
}

function toCssMatrix(M: Mat2D): string {
	return `matrix(${M[0].toFixed(5)},${M[1].toFixed(5)},${M[2].toFixed(5)},${M[3].toFixed(5)},${M[4].toFixed(3)},${M[5].toFixed(3)})`;
}

function clamp(v: number, lo: number, hi: number): number {
	return Math.max(lo, Math.min(hi, v));
}

function setVisible(el: HTMLElement | null, visible: boolean): void {
	if (el !== null) {
		el.style.display = visible ? "block" : "none";
	}
}

export function AvatarRig({
	state,
	size = 340,
	gazeTracking = true,
	plantedFeet = false,
	label,
	newsAt = 0,
	inspection,
}: AvatarRigProps) {
	const stageRef = useRef<HTMLButtonElement>(null);
	const [play] = useState(() => new AvatarPlay());
	const backCaseRef = useRef<HTMLDivElement>(null);
	const backHairRef = useRef<HTMLDivElement>(null);
	const hairCanvasRef = useRef<HTMLCanvasElement>(null);
	const hairSpriteRef = useRef<HTMLImageElement>(null);
	const bodyRef = useRef<HTMLCanvasElement>(null);
	const bodySpriteRef = useRef<HTMLImageElement>(null);
	const skirtRef = useRef<HTMLCanvasElement>(null);
	const skirtSpriteRef = useRef<HTMLImageElement>(null);
	const leftArmRef = useRef<HTMLCanvasElement>(null);
	const armSpriteRef = useRef<HTMLImageElement>(null);
	const bagRef = useRef<HTMLDivElement>(null);
	const headRef = useRef<HTMLDivElement>(null);
	const frontLeftCanvasRef = useRef<HTMLCanvasElement>(null);
	const frontLeftSpriteRef = useRef<HTMLImageElement>(null);
	const frontRightCanvasRef = useRef<HTMLCanvasElement>(null);
	const frontRightSpriteRef = useRef<HTMLImageElement>(null);
	const frontCenterCanvasRef = useRef<HTMLCanvasElement>(null);
	const frontCenterSpriteRef = useRef<HTMLImageElement>(null);
	const cheeksRef = useRef<HTMLImageElement>(null);

	// Eye layer refs
	const eyesTrackedRef = useRef<HTMLDivElement>(null);
	const eyesIrisRef = useRef<HTMLImageElement>(null);
	const eyesLashesOpenRef = useRef<HTMLImageElement>(null);
	const eyesLashesWideRef = useRef<HTMLImageElement>(null);
	const eyesHalfRef = useRef<HTMLImageElement>(null);
	const eyesClosedRef = useRef<HTMLImageElement>(null);
	const eyesHappyRef = useRef<HTMLImageElement>(null);

	// Mouth layer refs
	const mouthClosedRef = useRef<HTMLImageElement>(null);
	const mouthOpenSRef = useRef<HTMLImageElement>(null);
	const mouthOpenMRef = useRef<HTMLImageElement>(null);
	const mouthSmileRef = useRef<HTMLImageElement>(null);
	const mouthWavyRef = useRef<HTMLImageElement>(null);

	const stateRef = useRef<AvatarState>(state);
	const sizeRef = useRef<number>(size);
	const gazeRef = useRef<boolean>(gazeTracking);
	const plantedRef = useRef<boolean>(plantedFeet);
	const stateStartRef = useRef<number>(performance.now());
	const newsRef = useRef(newsAt);
	const inspectionRef = useRef(inspection);

	useEffect(() => {
		inspectionRef.current = inspection;
		play.pivots = inspection?.pivots ?? PIVOTS;
		play.tuning = inspection?.tuning;
	}, [inspection, play]);

	useEffect(() => {
		if (stateRef.current !== state) {
			stateRef.current = state;
			stateStartRef.current = performance.now();
		} else if (newsAt > newsRef.current)
			stateStartRef.current = performance.now();
		newsRef.current = newsAt;
	}, [state, newsAt]);

	useEffect(() => {
		sizeRef.current = size;
	}, [size]);

	useEffect(() => {
		gazeRef.current = gazeTracking;
	}, [gazeTracking]);

	useEffect(() => {
		plantedRef.current = plantedFeet;
	}, [plantedFeet]);

	useEffect(() => {
		let targetMouseX = 0;
		let targetMouseY = 0;
		let smoothMouseX = 0;
		let smoothMouseY = 0;
		/** How far its eyes follow the pointer: not at all while something else happens to it. */
		let attention = 1;
		let watches = true;

		let nextBlinkAt = performance.now() + 2600 + Math.random() * 2200;
		let blinkPhase: "open" | "half1" | "closed" | "half2" = "open";
		let blinkTimer = 0;

		const resetGaze = () => {
			targetMouseX = 0;
			targetMouseY = 0;
		};
		const onPointerMove = (e: PointerEvent) => {
			if (!gazeRef.current || stageRef.current === null)
				return resetGaze();
			const rect = stageRef.current.getBoundingClientRect();
			if (!rect.width || !rect.height) return resetGaze();
			const dx = e.clientX - (rect.left + rect.width * 0.5);
			const dy = e.clientY - (rect.top + rect.height * 0.36);
			const radius = clamp(rect.width * 1.1, 165, 385);
			const distance = Math.hypot(dx, dy);
			if (distance >= radius) return resetGaze();

			// Fade tracking over the outer quarter of the interaction area.
			const strength = Math.min(1, (radius - distance) / (radius * 0.25));
			targetMouseX = clamp(dx / (radius * 0.75), -1, 1) * strength;
			targetMouseY = clamp(dy / (radius * 0.75), -1, 1) * strength;
		};

		window.addEventListener("pointermove", onPointerMove, {
			passive: true,
		});
		window.addEventListener("blur", resetGaze);
		document.documentElement.addEventListener("pointerleave", resetGaze);

		let lastTime = performance.now();
		let rafId = 0;

		const backHair = backHairRef.current;
		const hairSprite = hairSpriteRef.current;
		const hairContext = hairCanvasRef.current?.getContext("2d");

		const frontLeftContext = frontLeftCanvasRef.current?.getContext("2d");
		const frontLeftSprite = frontLeftSpriteRef.current;
		const frontRightContext = frontRightCanvasRef.current?.getContext("2d");
		const frontRightSprite = frontRightSpriteRef.current;
		const frontCenterContext =
			frontCenterCanvasRef.current?.getContext("2d");

		const skirtContext = skirtRef.current?.getContext("2d");
		const sleeveContext = leftArmRef.current?.getContext("2d");
		const bodyContext = bodyRef.current?.getContext("2d");
		const bag = new BagRig();
		const skins = new Map<string, ReturnType<typeof clothPainter>>();
		const keys = new Map<string, string>();
		function paint(
			name: string,
			ctx: CanvasRenderingContext2D | null | undefined,
			sprite: HTMLImageElement | null,
			source: Parameters<typeof clothPainter>[2],
			output: Parameters<typeof clothPainter>[3],
			key: string,
			map: Parameters<ReturnType<typeof clothPainter>>[0],
			columns = 12,
			rows = 4,
			knots?: Parameters<typeof clothPainter>[6],
		) {
			if (
				!ctx ||
				!sprite?.complete ||
				!sprite.naturalWidth ||
				keys.get(name) === key
			)
				return;
			let draw = skins.get(name);
			if (!draw) {
				draw = clothPainter(
					ctx,
					sprite,
					source,
					output,
					columns,
					rows,
					knots,
				);
				skins.set(name, draw);
			}
			draw(map);
			keys.set(name, key);
		}
		let smoothBlushLift = 0;
		const footContact = new LandingContact();
		const tick = (now: number) => {
			const dt = Math.min((now - lastTime) / 1000, 0.05);
			lastTime = now;
			const t = now / 1000;
			const st = stateRef.current;
			const stAge = (now - stateStartRef.current) / 1000;
			const S = sizeRef.current;
			const scaleRatio = S / 340;

			// Smooth pointer interpolation
			const mxGoal =
				gazeRef.current && st !== "thinking" ? targetMouseX : 0;
			const myGoal =
				gazeRef.current && st !== "thinking" ? targetMouseY : 0;
			smoothMouseX += (mxGoal - smoothMouseX) * Math.min(1, dt * 8);
			smoothMouseY += (myGoal - smoothMouseY) * Math.min(1, dt * 8);
			attention += ((watches ? 1 : 0) - attention) * Math.min(1, dt * 12);
			const smiles = st === "done" && stAge < SMILE;

			// Blink schedule (disabled during thinking, a smile, error)
			if (st === "thinking" || smiles || st === "error") {
				blinkPhase = "open";
			} else if (blinkPhase === "open") {
				if (now >= nextBlinkAt) {
					blinkPhase = "half1";
					blinkTimer = 0;
				}
			} else {
				blinkTimer += dt * 1000;
				if (blinkPhase === "half1" && blinkTimer > 38) {
					blinkPhase = "closed";
					blinkTimer = 0;
				} else if (blinkPhase === "closed" && blinkTimer > 82) {
					blinkPhase = "half2";
					blinkTimer = 0;
				} else if (blinkPhase === "half2" && blinkTimer > 42) {
					blinkPhase = "open";
					nextBlinkAt = now + 2600 + Math.random() * 3400;
				}
			}

			// Kinematics parameters by state
			let torsoRot = Math.sin(t * 1.15) * 0.7;
			let torsoScaleY = 1 + Math.sin(t * 1.85) * 0.008;
			let torsoScaleX = 1 - Math.sin(t * 1.85) * 0.003;
			let rootTy = 0;
			let rootTx = 0;
			let headGoalRot =
				smoothMouseX * 4.4 + Math.sin(t * 1.15 - 0.5) * 1.1;
			let eyeX = smoothMouseX;
			let eyeY = smoothMouseY;
			let mouthMode: Mouth = "closed";
			let eyeMode: Eyes = "tracked";

			if (st === "thinking") {
				torsoRot = -1.6 + Math.sin(t * 0.9) * 0.5;
				headGoalRot = -5.4 + Math.sin(t * 1.1) * 1.3;
				eyeMode = "closed"; // User requested closed eyes when thinking
				mouthMode = "closed";
			} else if (st === "working") {
				torsoRot = Math.sin(t * 2.2) * 1.1;
				torsoScaleY = 1 + Math.sin(t * 3.1) * 0.011;
				headGoalRot = smoothMouseX * 3.2 + Math.sin(t * 2.6) * 2.1;
				eyeX = clamp(
					smoothMouseX * 0.6 + Math.sin(t * 1.8) * 0.45,
					-1,
					1,
				);
				eyeY = clamp(smoothMouseY * 0.5 + 0.2, -1, 1);
				mouthMode = Math.sin(t * 4.5) > 0.72 ? "open_s" : "closed";
			} else if (st === "talking") {
				torsoRot = Math.sin(t * 2.4) * 1.1;
				torsoScaleY = 1 + Math.sin(t * 3.4) * 0.012;
				headGoalRot = smoothMouseX * 4.0 + Math.sin(t * 3.2) * 2.3;
				const lip = Math.sin(t * 17.0) + 0.55 * Math.sin(t * 27.3);
				if (lip > 0.65) mouthMode = "open_m";
				else if (lip > -0.15) mouthMode = "open_s";
				else mouthMode = "closed";
			} else if (st === "done") {
				const hop =
					stAge < 0.75
						? Math.abs(Math.sin(stAge * Math.PI * 2.66)) *
							Math.exp(-stAge * 2.2)
						: 0;
				rootTy = -hop * 14 * scaleRatio;
				torsoScaleY = 1 + hop * 0.032 + Math.sin(t * 1.85) * 0.008;
				torsoScaleX = 1 - hop * 0.015;
				const joy = clamp((SMILE + SETTLE - stAge) / SETTLE, 0, 1);
				torsoRot += (Math.sin(t * 2.0) * 1.4 - torsoRot) * joy;
				headGoalRot += (Math.sin(t * 2.5) * 3.2 - headGoalRot) * joy;
				if (smiles) {
					eyeMode = "happy";
					mouthMode = "smile";
				}
			} else if (st === "error") {
				const shiver =
					Math.sin(t * 38) * Math.exp(-Math.min(stAge, 2.5) * 0.65);
				rootTx = shiver * 2.6 * scaleRatio;
				torsoRot = -1.2 + shiver * 0.7;
				headGoalRot = -3.4 + shiver * 1.5;
				eyeMode = "wide";
				mouthMode = "wavy";
			}

			// Override eyes during natural blink
			if (eyeMode === "tracked") {
				if (blinkPhase === "half1" || blinkPhase === "half2")
					eyeMode = "half";
				else if (blinkPhase === "closed") eyeMode = "closed";
			}

			const shape = play.step(dt, now, {
				torso: torsoRot,
				head: headGoalRot,
				aside: rootTx,
			});
			watches = shape.watches;
			eyeMode = shape.eyes ?? eyeMode;
			mouthMode = shape.mouth ?? mouthMode;
			eyeX *= attention;
			eyeY *= attention;
			torsoRot = shape.torso;
			rootTy += shape.y * S;
			torsoScaleY -= shape.press;
			torsoScaleX += shape.press * 0.55;
			// Pressed together, the face and the hair give way too; pulled long they keep their shape.
			const inspector = inspectionRef.current;
			const pivots = inspector?.pivots ?? PIVOTS;
			const liveSquash = Math.max(0, shape.press);
			const inertia = inspector?.physics === false ? 0 : 1;
			const pose: AvatarPose = inspector?.pose ?? {
				rootX: rootTx / S,
				rootY: rootTy / S,
				torso: torsoRot,
				scaleX: torsoScaleX,
				scaleY: torsoScaleY,
				head: shape.head,
				squash: liveSquash,
				// Pose values stay local so capturing a live frame for manual editing preserves its look.
				hair: play.calm
					? 0
					: -localHangAngle(
							shape.hair * inertia,
							shape.head,
							1 + liveSquash * 0.55,
							1 - liveSquash,
						),
				hairWave: play.calm ? 0 : shape.hairWave * inertia,
				hairFloat: play.calm ? 0 : shape.hairFloat * inertia,
				skirt: play.calm
					? 0
					: localHangAngle(
							shape.skirt * inertia,
							torsoRot,
							torsoScaleX,
							torsoScaleY,
						),
				skirtWave: play.calm ? 0 : shape.skirtWave * inertia,
				skirtFlare: shape.skirtFlare,
				arm: shape.arm,
				elbow: shape.elbow,
				bag: shape.bag,
				eyeX,
				eyeY,
				eyes: eyeMode,
				mouth: mouthMode,
			};
			if (inspector?.pose !== undefined) {
				rootTx = pose.rootX * S;
				rootTy = pose.rootY * S;
				torsoRot = pose.torso;
				torsoScaleX = pose.scaleX;
				torsoScaleY = pose.scaleY;
				eyeX = pose.eyeX;
				eyeY = pose.eyeY;
				eyeMode = pose.eyes;
				mouthMode = pose.mouth;
			}
			const squash = pose.squash;

			// 2D Forward Kinematics Matrix Hierarchy (origin 0,0 in px)
			const footX = pivots.foot[0] * S;
			const footY = pivots.foot[1] * S;
			const neckX = pivots.neck[0] * S;
			const neckY = pivots.neck[1] * S;
			const waistX = pivots.waist[0] * S;
			const waistY = pivots.waist[1] * S;
			const shoulderX = pivots.shoulder[0] * S;
			const shoulderY = pivots.shoulder[1] * S;
			const handX = pivots.hand[0] * S;
			const handY = pivots.hand[1] * S;
			const backX = pivots.back[0] * S;
			const backY = pivots.back[1] * S;

			const M_torso = mul(
				mTranslate(rootTx, rootTy),
				around(
					footX,
					footY,
					mul(mRotate(torsoRot), mScale(torsoScaleX, torsoScaleY)),
				),
			);
			const M_backCase = mul(
				M_torso,
				around(backX, backY, mRotate(torsoRot * 0.12)),
			);
			const armAngle = Math.round(pose.arm * 4) / 4;
			const M_leftArm = mul(
				M_torso,
				around(shoulderX, shoulderY, mRotate(armAngle)),
			);
			// Head pins strictly to transformed neck world coordinates (no neck separation!)
			const [worldNeckX, worldNeckY] = applyPt(M_torso, neckX, neckY);
			const M_head = mul(
				mTranslate(worldNeckX - neckX, worldNeckY - neckY),
				around(
					neckX,
					neckY,
					mul(
						mRotate(pose.head),
						mScale(1 + squash * 0.55, 1 - squash),
					),
				),
			);

			const torsoArt = artTransform(M_torso, S);
			const headArt = artTransform(M_head, S);
			const shoulderArt: Vec = [
				(shoulderX / S) * CLOTH_SIZE,
				(shoulderY / S) * CLOTH_SIZE,
			];
			const handArt: Vec = [
				(handX / S) * CLOTH_SIZE,
				(handY / S) * CLOTH_SIZE,
			];
			const elbowAngle = Math.round(pose.elbow * 4) / 4;
			const sleeve = sleeveSkin(armAngle, ...shoulderArt, elbowAngle);
			const grip = torsoArt.world(...sleeve(...handArt));
			const manual = inspector?.pose !== undefined;
			const physics =
				!manual && inspector?.physics !== false && !play.calm;
			const values =
				inspector?.warp ??
				(play.calm && !manual
					? NEUTRAL_WARP
					: poseWarps(pose.hair, pose.skirt));
			const quantize = (v: number) =>
				Math.round(clamp(v, -1, 1) * 160) / 160;
			const flare = quantize(
				inspector?.warpFlare ??
					(physics || manual ? pose.skirtFlare / 0.13 : 0),
			);
			const hairFloat = quantize(
				inspector?.warpFlare ??
					(physics || manual ? (pose.hairFloat ?? 0) : 0),
			);
			const hairWave = quantize(
				inspector?.warpWave ??
					(physics || manual ? (pose.hairWave ?? 0) : 0),
			);
			const skirtWave = quantize(
				inspector?.warpWave ??
					(physics || manual ? (pose.skirtWave ?? 0) : 0),
			);
			const frontLeftWarp = makeWarp(
				"frontLeft",
				quantize(values.frontLeft),
				hairFloat,
				hairWave,
			);
			const frontRightWarp = makeWarp(
				"frontRight",
				quantize(values.frontRight),
				hairFloat,
				hairWave,
			);
			const backWarp = makeWarp(
				"back",
				quantize(values.back),
				hairFloat,
				hairWave,
			);
			const bagMoving = physics && play.draggedZone !== "bag";
			const bagPose =
				torsoRot + pose.arm * 0.35 + (physics || manual ? pose.bag : 0);
			const [bagRoot, bagEnd] = bag.step(
				dt,
				grip,
				bagPose,
				bagMoving,
				inspector?.tuning?.bag,
			);
			const sole =
				(torsoArt.world(225, 497)[1] + torsoArt.world(308, 497)[1]) / 2;
			const contact = footContact.step(
				dt,
				497 - sole,
				torsoRot,
				!physics || play.draggedZone !== undefined,
			);
			const planted = physics ? contact : 0;
			const person = humanoidRig(
				torsoArt.world,
				torsoArt.local,
				headArt.world,
				sleeve,
				shoulderArt,
				handArt,
				planted,
				plantedRef.current,
			);
			const legs = thighs(person.body);
			const skirtWarp = drapeSkirt(
				makeWarp("skirt", quantize(values.skirt), flare, skirtWave),
				legs,
			);
			const angle =
				Math.atan2(-(bagEnd[0] - bagRoot[0]), bagEnd[1] - bagRoot[1]) /
					DEG -
				Math.atan2(-16, 67) / DEG;
			const M_bag = mul(
				mTranslate(
					(bagRoot[0] * S) / CLOTH_SIZE - handX,
					(bagRoot[1] * S) / CLOTH_SIZE - handY,
				),
				around(handX, handY, mRotate(angle)),
			);
			const movingKey = (
				points: readonly Vec[],
				toLocal: (x: number, y: number) => Vec,
			) =>
				points
					.map((p) => toLocal(...p).map((v) => Math.round(v * 2)))
					.join("/");
			paint(
				"skirt",
				skirtContext,
				skirtSpriteRef.current,
				SKIRT_SOURCE,
				SKIRT_OUTPUT,
				`${skirtWarp.value}/${skirtWarp.flare}/${skirtWarp.wave}/${legs.flat().join()}`,
				skirtWarp.map,
				5,
				2,
				skirtWarp.knots,
			);
			paint(
				"sleeve",
				sleeveContext,
				armSpriteRef.current,
				SLEEVE_SOURCE,
				SLEEVE_OUTPUT,
				`${armAngle}/${elbowAngle}/${shoulderArt[0]}/${shoulderArt[1]}`,
				sleeve,
				12,
				4,
			);
			paint(
				"body",
				bodyContext,
				bodySpriteRef.current,
				BODY_SOURCE,
				BODY_OUTPUT,
				movingKey(
					person.anatomy
						.filter((b) => /^(femur|shin|foot)\d$/.test(b.id))
						.map((b) => b.to),
					torsoArt.local,
				),
				person.body,
				14,
				5,
			);
			paint(
				"back hair",
				hairContext,
				hairSprite ?? null,
				[126, 17, 379, 320],
				[57, 16, 461, 349],
				`${backWarp.value}/${backWarp.flare}/${backWarp.wave}`,
				backWarp.map,
				6,
				3,
				backWarp.knots,
			);
			paint(
				"front left",
				frontLeftContext,
				frontLeftSprite ?? null,
				[152, 110, 208, 282],
				[44, 104, 282, 326],
				`${frontLeftWarp.value}/${frontLeftWarp.flare}/${frontLeftWarp.wave}`,
				frontLeftWarp.map,
				4,
				3,
				frontLeftWarp.knots,
			);
			paint(
				"front right",
				frontRightContext,
				frontRightSprite ?? null,
				[272, 110, 332, 280],
				[204, 104, 448, 326],
				`${frontRightWarp.value}/${frontRightWarp.flare}/${frontRightWarp.wave}`,
				frontRightWarp.map,
				4,
				3,
				frontRightWarp.knots,
			);
			paint(
				"front center",
				frontCenterContext,
				frontCenterSpriteRef.current,
				[153, 17, 332, 167],
				[110, 8, 376, 184],
				`${frontLeftWarp.value}/${frontRightWarp.value}/${hairFloat}/${hairWave}`,
				makeCrownWarp(frontLeftWarp, frontRightWarp),
				4,
				4,
			);
			const headTransform = toCssMatrix(M_head);
			if (backHair) backHair.style.transform = headTransform;

			if (backCaseRef.current !== null)
				backCaseRef.current.style.transform = toCssMatrix(M_backCase);
			if (bodyRef.current !== null)
				bodyRef.current.style.transform = toCssMatrix(M_torso);
			if (skirtRef.current !== null)
				skirtRef.current.style.transform = toCssMatrix(M_torso);
			if (leftArmRef.current !== null)
				leftArmRef.current.style.transform = toCssMatrix(M_torso);
			if (bagRef.current !== null)
				bagRef.current.style.transform = toCssMatrix(M_bag);
			if (headRef.current !== null)
				headRef.current.style.transform = headTransform;

			// Independent cheeks: subtle gaze parallax + gentle upward lift when smiling!
			const blushGoal =
				eyeMode === "happy" || mouthMode === "smile" ? 1 : 0;
			smoothBlushLift +=
				(blushGoal - smoothBlushLift) * Math.min(1, dt * 11);
			if (cheeksRef.current !== null) {
				const cheekDx = eyeX * 1.4 * scaleRatio;
				const cheekDy =
					(eyeY * 0.8 - smoothBlushLift * 2.6) * scaleRatio;
				cheeksRef.current.style.transform = `translate3d(${cheekDx.toFixed(2)}px, ${cheekDy.toFixed(2)}px, 0)`;
			}

			// 3-layer eye tracking (small frame parallax + large masked iris travel)
			const frameDx = eyeX * 3.2 * scaleRatio;
			const frameDy = eyeY * 1.2 * scaleRatio;
			const irisDx = eyeX * 10.8 * scaleRatio;
			const irisDy = eyeY * 4.4 * scaleRatio;

			const showTracked = eyeMode === "tracked" || eyeMode === "wide";
			setVisible(eyesTrackedRef.current, showTracked);
			if (eyesTrackedRef.current !== null && showTracked) {
				eyesTrackedRef.current.style.transform = `translate3d(${frameDx.toFixed(2)}px, ${frameDy.toFixed(2)}px, 0)`;
			}
			if (eyesIrisRef.current !== null && showTracked) {
				eyesIrisRef.current.style.transform = `translate3d(${irisDx.toFixed(2)}px, ${irisDy.toFixed(2)}px, 0)`;
			}
			setVisible(eyesLashesOpenRef.current, eyeMode === "tracked");
			setVisible(eyesLashesWideRef.current, eyeMode === "wide");
			setVisible(eyesHalfRef.current, eyeMode === "half");
			setVisible(eyesClosedRef.current, eyeMode === "closed");
			setVisible(eyesHappyRef.current, eyeMode === "happy");

			// Mouth visibility (explicit inline display)
			setVisible(mouthClosedRef.current, mouthMode === "closed");
			setVisible(mouthOpenSRef.current, mouthMode === "open_s");
			setVisible(mouthOpenMRef.current, mouthMode === "open_m");
			setVisible(mouthSmileRef.current, mouthMode === "smile");
			setVisible(mouthWavyRef.current, mouthMode === "wavy");

			if (inspector?.onFrame !== undefined) {
				const joint = (matrix: Mat2D, x: number, y: number) => {
					const [px, py] = applyPt(matrix, x, y);
					return [px / S, py / S] as const;
				};
				inspector.onFrame(
					{
						pose,
						joints: {
							foot: joint(M_torso, footX, footY),
							back: joint(M_backCase, backX, backY),
							waist: joint(M_torso, waistX, waistY),
							shoulder: joint(M_leftArm, shoulderX, shoulderY),
							hand: joint(M_bag, handX, handY),
							neck: joint(M_head, neckX, neckY),
						},
						bones: [
							...person.anatomy,
							{
								id: "bag-1",
								label: "かばん",
								group: "gear",
								mode: bagMoving ? "physics" : "fk",
								from: bagRoot,
								to: bagEnd,
							},
							{
								id: "case",
								label: "背中のケース",
								group: "gear",
								mode: "fk",
								from: artTransform(M_backCase, S).world(
									301,
									153,
								),
								to: artTransform(M_backCase, S).world(211, 372),
							},
						],
						warps: [
							frontLeftWarp,
							frontRightWarp,
							backWarp,
							skirtWarp,
						].map(
							({
								id,
								value,
								wave,
								flare: f,
								cols,
								rows,
								fixed,
								points,
							}) => ({
								id,
								value,
								wave,
								flare: f,
								cols,
								rows,
								fixed,
								points: points.map(([x, y]) =>
									(id === "skirt" ? torsoArt : headArt).world(
										x,
										y,
									),
								),
							}),
						),
						warpFlare: flare,
						reaction: play.doing,
					},
					play,
				);
			}
			rafId = requestAnimationFrame(tick);
		};

		rafId = requestAnimationFrame(tick);
		return () => {
			cancelAnimationFrame(rafId);
			window.removeEventListener("pointermove", onPointerMove);
			window.removeEventListener("blur", resetGaze);
			document.documentElement.removeEventListener(
				"pointerleave",
				resetGaze,
			);
		};
	}, [play]);

	const hold = (e: ReactPointerEvent<HTMLButtonElement>) => {
		const zone = (e.target as HTMLElement).dataset.zone as Zone | undefined;
		if (
			e.button !== 0 ||
			zone === undefined ||
			stageRef.current?.dataset.held !== undefined
		)
			return;
		const el = e.currentTarget;
		const { pointerId, clientX, clientY } = e;
		const at = (p: {
			readonly clientX: number;
			readonly clientY: number;
		}) => {
			const { left, top, width, height } = el.getBoundingClientRect();
			return {
				x: (p.clientX - left) / width,
				y: (p.clientY - top) / height,
			};
		};
		let pulls = false;
		el.setPointerCapture(pointerId);
		el.dataset.held = "";
		play.calm = window.matchMedia(
			"(prefers-reduced-motion: reduce)",
		).matches;
		play.hold(zone, at(e));
		const ends = new AbortController();
		const { signal } = ends;
		const end = (meant: boolean) => (u: globalThis.PointerEvent) => {
			if (u.pointerId !== pointerId) return;
			ends.abort();
			delete el.dataset.held;
			if (meant) play.release(performance.now());
			else play.cancel(performance.now());
		};
		const move = (m: globalThis.PointerEvent) => {
			if (m.pointerId !== pointerId) return;
			pulls ||=
				Math.hypot(m.clientX - clientX, m.clientY - clientY) >=
				PULL_FROM;
			if (pulls) play.pull(at(m), performance.now());
		};
		el.addEventListener("pointermove", move, { signal });
		el.addEventListener("pointerup", end(true), { signal });
		el.addEventListener("pointercancel", end(false), { signal });
		el.addEventListener("lostpointercapture", end(false), { signal });
	};

	const layerStyle = {
		position: "absolute" as const,
		inset: 0,
		width: "100%",
		height: "100%",
		transformOrigin: "0 0",
		willChange: "transform",
		pointerEvents: "none" as const,
	};

	const imgStyle = {
		position: "absolute" as const,
		inset: 0,
		width: "100%",
		height: "100%",
		objectFit: "contain" as const,
		userSelect: "none" as const,
		pointerEvents: "none" as const,
	};

	const irisMaskStyle = {
		position: "absolute" as const,
		inset: 0,
		width: "100%",
		height: "100%",
		WebkitMaskImage: `url("${AVATAR_ASSETS.eyesSclera}")`,
		maskImage: `url("${AVATAR_ASSETS.eyesSclera}")`,
		WebkitMaskSize: "100% 100%",
		maskSize: "100% 100%",
		WebkitMaskRepeat: "no-repeat",
		maskRepeat: "no-repeat",
		pointerEvents: "none" as const,
	};

	return (
		<button
			aria-label={label}
			className={styles.avatar}
			data-avatar=""
			onClick={(e) => {
				// The keyboard's: a pointer's is told by its going up.
				if (e.detail !== 0) return;
				play.calm = window.matchMedia(
					"(prefers-reduced-motion: reduce)",
				).matches;
				play.tap("body", performance.now());
			}}
			// Playing with it leaves the caret in the field it is in.
			onMouseDown={(e) => e.preventDefault()}
			onPointerDown={hold}
			ref={stageRef}
			style={{ width: `${size}px`, height: `${size}px` }}
			type="button"
		>
			<div ref={backCaseRef} style={layerStyle}>
				<img
					alt=""
					draggable={false}
					src={AVATAR_ASSETS.backCase}
					style={imgStyle}
				/>
			</div>
			<div aria-hidden="true" ref={backHairRef} style={layerStyle}>
				<canvas
					data-back-hair=""
					height={HAIR_SIZE}
					ref={hairCanvasRef}
					style={imgStyle}
					width={HAIR_SIZE}
				>
					<img
						alt=""
						draggable={false}
						ref={hairSpriteRef}
						src={AVATAR_ASSETS.backHair}
					/>
				</canvas>
			</div>
			<div ref={bagRef} style={layerStyle}>
				<img
					alt=""
					draggable={false}
					src={AVATAR_ASSETS.bag}
					style={imgStyle}
				/>
			</div>
			<canvas
				data-avatar-body=""
				ref={bodyRef}
				height={BODY_HEIGHT}
				width={CLOTH_SIZE}
				style={{
					...layerStyle,
					height: `${(BODY_HEIGHT / CLOTH_SIZE) * 100}%`,
				}}
			>
				<img
					alt=""
					draggable={false}
					ref={bodySpriteRef}
					src={AVATAR_ASSETS.body}
				/>
			</canvas>
			<canvas
				data-avatar-skirt=""
				height={CLOTH_SIZE}
				ref={skirtRef}
				style={layerStyle}
				width={CLOTH_SIZE}
			>
				<img
					alt=""
					draggable={false}
					ref={skirtSpriteRef}
					src={AVATAR_ASSETS.skirt}
				/>
			</canvas>
			<canvas
				data-avatar-left-arm=""
				height={CLOTH_SIZE}
				ref={leftArmRef}
				style={layerStyle}
				width={CLOTH_SIZE}
			>
				<img
					alt=""
					draggable={false}
					ref={armSpriteRef}
					src={AVATAR_ASSETS.leftArm}
				/>
			</canvas>
			<div data-avatar-head="" ref={headRef} style={layerStyle}>
				{/* Mid-hair sits behind the face/ears so the right ear naturally overlaps it */}
				{/* (cut at the ear's lower edge, below which its end would show when the side lock swings out) */}
				<img
					alt=""
					data-avatar-mid-hair=""
					draggable={false}
					src={AVATAR_ASSETS.midHair}
					style={{
						...imgStyle,
						clipPath: `inset(0 0 ${100 - (180 / HAIR_SIZE) * 100}% 0)`,
					}}
				/>
				{/* Completed face base (forehead + ears + jawline, no blush) */}
				<img
					alt=""
					data-avatar-face=""
					draggable={false}
					src={AVATAR_ASSETS.face}
					style={imgStyle}
				/>
				{/* Independent left & right hanging side locks (zero width stretching!) */}
				<div aria-hidden="true" style={imgStyle}>
					<canvas
						data-front-hair=""
						data-front-hair-left=""
						height={HAIR_SIZE}
						ref={frontLeftCanvasRef}
						style={imgStyle}
						width={HAIR_SIZE}
					>
						<img
							alt=""
							draggable={false}
							ref={frontLeftSpriteRef}
							src={AVATAR_ASSETS.frontLeft}
						/>
					</canvas>
				</div>
				<div aria-hidden="true" style={imgStyle}>
					<canvas
						data-front-hair-right=""
						height={HAIR_SIZE}
						ref={frontRightCanvasRef}
						style={imgStyle}
						width={HAIR_SIZE}
					>
						<img
							alt=""
							draggable={false}
							ref={frontRightSpriteRef}
							src={AVATAR_ASSETS.frontRight}
						/>
					</canvas>
				</div>
				{/* Crown & central bangs over the tops of both side locks: at the sides it bends along with them */}
				<div aria-hidden="true" style={imgStyle}>
					<canvas
						data-front-hair-center=""
						height={HAIR_SIZE}
						ref={frontCenterCanvasRef}
						style={imgStyle}
						width={HAIR_SIZE}
					>
						<img
							alt=""
							draggable={false}
							ref={frontCenterSpriteRef}
							src={AVATAR_ASSETS.frontCenter}
						/>
					</canvas>
				</div>

				{/* 3-Layer Masked Iris Tracking Eyes */}
				<div
					ref={eyesTrackedRef}
					style={{ ...layerStyle, display: "block" }}
				>
					<img
						alt=""
						draggable={false}
						src={AVATAR_ASSETS.eyesSclera}
						style={imgStyle}
					/>
					<div style={irisMaskStyle}>
						<img
							alt=""
							draggable={false}
							ref={eyesIrisRef}
							src={AVATAR_ASSETS.eyesIris}
							style={{ ...imgStyle, willChange: "transform" }}
						/>
					</div>
					<img
						alt=""
						draggable={false}
						ref={eyesLashesOpenRef}
						src={AVATAR_ASSETS.eyesLashesOpen}
						style={{ ...imgStyle, display: "block" }}
					/>
					<img
						alt=""
						draggable={false}
						ref={eyesLashesWideRef}
						src={AVATAR_ASSETS.eyesLashesWide}
						style={{ ...imgStyle, display: "none" }}
					/>
				</div>

				{/* Flat Eye Expressions (strict inline display toggle) */}
				<img
					alt=""
					draggable={false}
					ref={eyesHalfRef}
					src={AVATAR_ASSETS.eyesHalf}
					style={{ ...imgStyle, display: "none" }}
				/>
				<img
					alt=""
					draggable={false}
					ref={eyesClosedRef}
					src={AVATAR_ASSETS.eyesClosed}
					style={{ ...imgStyle, display: "none" }}
				/>
				<img
					alt=""
					data-eyes-happy=""
					draggable={false}
					ref={eyesHappyRef}
					src={AVATAR_ASSETS.eyesHappy}
					style={{ ...imgStyle, display: "none" }}
				/>

				{/* Mouth Expressions */}
				<img
					alt=""
					draggable={false}
					ref={mouthClosedRef}
					src={AVATAR_ASSETS.mouthClosed}
					style={{ ...imgStyle, display: "block" }}
				/>
				<img
					alt=""
					draggable={false}
					ref={mouthOpenSRef}
					src={AVATAR_ASSETS.mouthOpenS}
					style={{ ...imgStyle, display: "none" }}
				/>
				<img
					alt=""
					draggable={false}
					ref={mouthOpenMRef}
					src={AVATAR_ASSETS.mouthOpenM}
					style={{ ...imgStyle, display: "none" }}
				/>
				<img
					alt=""
					draggable={false}
					ref={mouthSmileRef}
					src={AVATAR_ASSETS.mouthSmile}
					style={{ ...imgStyle, display: "none" }}
				/>
				<img
					alt=""
					draggable={false}
					ref={mouthWavyRef}
					src={AVATAR_ASSETS.mouthWavy}
					style={{ ...imgStyle, display: "none" }}
				/>

				{/* Independent Cheeks Layer (closed 4xSS rosy ovals on top of face + side locks) */}
				<img
					alt=""
					data-avatar-cheeks=""
					draggable={false}
					ref={cheeksRef}
					src={AVATAR_ASSETS.cheeks}
					style={{ ...imgStyle, willChange: "transform" }}
				/>
			</div>
			{ZONES.map(([zone, box]) => (
				<span data-zone={zone} key={zone} style={box} />
			))}
		</button>
	);
}
