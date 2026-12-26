// Optional developer preview inputs and the actual rendered FK frame.
// All translations are normalized to the master square; all angles are degrees.
import type {
	AvatarPivots,
	AvatarPlay,
	Eyes,
	MotionTuning,
	Mouth,
} from "./avatar-play";
import type { BoneView } from "./avatar-skeleton";
import type { WarpValues, WarpView } from "./avatar-warp";

export interface AvatarPose {
	readonly rootX: number;
	readonly rootY: number;
	readonly torso: number;
	readonly scaleX: number;
	readonly scaleY: number;
	readonly head: number;
	readonly squash: number;
	/** Local hair compensation in degrees, converted to an authored warp parameter. */
	readonly hair: number;
	readonly hairWave?: number;
	readonly hairFloat?: number;
	/** Local hem compensation in degrees, converted to an authored warp parameter. */
	readonly skirt: number;
	readonly skirtWave?: number;
	readonly skirtFlare: number;
	readonly arm: number;
	readonly elbow: number;
	readonly bag: number;
	readonly eyeX: number;
	readonly eyeY: number;
	readonly eyes: Eyes;
	readonly mouth: Mouth;
}

export const NEUTRAL_POSE: AvatarPose = {
	rootX: 0,
	rootY: 0,
	torso: 0,
	scaleX: 1,
	scaleY: 1,
	head: 0,
	squash: 0,
	hair: 0,
	skirt: 0,
	skirtFlare: 0,
	arm: 0,
	elbow: 0,
	bag: 0,
	eyeX: 0,
	eyeY: 0,
	eyes: "tracked",
	mouth: "closed",
};

export interface AvatarFrame {
	readonly pose: AvatarPose;
	/** World-space positions of the real six FK pivots, normalized to the master square. */
	readonly joints: AvatarPivots;
	/** Actual FK/IK and equipment bones in 512px artboard coordinates. */
	readonly bones?: readonly BoneView[];
	readonly warps?: readonly WarpView[];
	readonly warpFlare?: number;
	readonly reaction: string | undefined;
}

export interface AvatarInspection {
	readonly physics?: boolean;
	/** In the warp lab, inspect authored shapes without an inertial driver. */
	readonly warp?: WarpValues;
	readonly warpFlare?: number;
	readonly warpWave?: number;
	readonly pivots?: AvatarPivots;
	readonly tuning?: MotionTuning;
	/** A complete manual pose replaces the simulated pose for rendering only. */
	readonly pose?: AvatarPose | undefined;
	readonly onFrame?: (frame: AvatarFrame, play: AvatarPlay) => void;
}
