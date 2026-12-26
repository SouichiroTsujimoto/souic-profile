// The separated outfit sprites live on the same 512 px artboard as the hair.
export const CLOTH_SIZE = 512;
const DEG = Math.PI / 180;

/** Unrotate and unscale the screen-space down vector into the artboard's coordinates. */
export function localHangAngle(
	worldAngle: number,
	parentAngle: number,
	scaleX: number,
	scaleY: number,
) {
	const angle = (worldAngle - parentAngle) * DEG;
	return Math.atan2(Math.sin(angle) / scaleX, Math.cos(angle) / scaleY) / DEG;
}
type Point = readonly [number, number];
type Bounds = readonly [
	left: number,
	top: number,
	right: number,
	bottom: number,
];

// Transparent padding around the sprites, including room for the deformed hem/hand.
export const SKIRT_SOURCE: Bounds = [178, 298, 315, 370];
export const SKIRT_OUTPUT: Bounds = [102, 296, 393, 378];
export const SLEEVE_SOURCE: Bounds = [285, 226, 342, 375];
export const SLEEVE_OUTPUT: Bounds = [199, 224, 427, 471];
export const SKIRT_CHAINS = [
	[
		[214, 306],
		[203, 354],
	],
	[
		[250, 306],
		[250, 360],
	],
	[
		[286, 306],
		[298, 355],
	],
] as const;
const SKIRT_PIN_END = 308;
const SKIRT_HEM_Y = 360;
const SLEEVE_PIN_END = 291;
const SLEEVE_FREE_START = 329;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Three drape chains share the sway; left/right spread with flare, center does not. The waistband is not skinned. */
export function skirtDrape(
	sway: number,
	flare: number,
	waistX: number,
	waistY: number,
) {
	const a = sway * DEG;
	const bendStart = Math.min(320, Math.max(SKIRT_PIN_END, waistY));
	const length = SKIRT_HEM_Y - bendStart;
	const drop = 1 - flare * 0.25;
	return (x: number, y: number): Point => {
		if (y <= bendStart) return [x, y];
		const t = (y - bendStart) / length;
		const weight = t < 1 ? t * t * (2 - t) : t;
		return [
			x -
				Math.sin(a) * drop * length * weight +
				(x - waistX) * flare * weight,
			y + (Math.cos(a) * drop - 1) * length * weight,
		];
	};
}

/** The original sleeve/bodice seam is bound to the torso. Blend down to the freely rotating cuff and hand. */
export const SLEEVE_ELBOW = [303, 290] as const;

export function sleeveSkin(
	angle: number,
	shoulderX: number,
	shoulderY: number,
	elbow = 0,
) {
	const cos = Math.cos(angle * DEG);
	const sin = Math.sin(angle * DEG);
	return (x: number, y: number): Point => {
		if (y <= SLEEVE_PIN_END) return [x, y];
		const w = smooth(
			clamp01(
				(y - SLEEVE_PIN_END) / (SLEEVE_FREE_START - SLEEVE_PIN_END),
			),
		);
		const [ex, ey] = SLEEVE_ELBOW;
		const flex = elbow * DEG * w;
		const fx = ex + (x - ex) * Math.cos(flex) - (y - ey) * Math.sin(flex);
		const fy = ey + (x - ex) * Math.sin(flex) + (y - ey) * Math.cos(flex);
		const dx = fx - shoulderX;
		const dy = fy - shoulderY;
		return [
			fx + w * ((cos - 1) * dx - sin * dy),
			fy + w * (sin * dx + (cos - 1) * dy),
		];
	};
}

/** A small texture mesh. Rasterize into one buffer so triangle boundaries never show canvas clip seams. */
export function clothPainter(
	ctx: CanvasRenderingContext2D,
	image: HTMLImageElement,
	source: Bounds,
	output: Bounds,
	stepX = Number.POSITIVE_INFINITY,
	stepY = 2,
	knots?: { readonly x: readonly number[]; readonly y: readonly number[] },
) {
	const [sx, sy, sr, sb] = source;
	const [ox, oy, or, ob] = output;
	const sw = sr - sx;
	const sh = sb - sy;
	const dw = or - ox;
	const dh = ob - oy;
	ctx.drawImage(image, 0, 0, CLOTH_SIZE, CLOTH_SIZE);
	const src = ctx.getImageData(sx, sy, sw, sh).data;
	const result = ctx.createImageData(dw, dh);
	const dst = result.data;
	ctx.clearRect(0, 0, CLOTH_SIZE, CLOTH_SIZE);

	function sample(atX: number, atY: number, dest: number) {
		const u = Math.min(sw - 1, Math.max(0, atX - sx - 0.5));
		const v = Math.min(sh - 1, Math.max(0, atY - sy - 0.5));
		const x = Math.floor(u);
		const y = Math.floor(v);
		const fx = u - x;
		const fy = v - y;
		const i = (y * sw + x) * 4;
		const j = x + 1 < sw ? i + 4 : i;
		const k = y + 1 < sh ? i + 4 * sw : i;
		const l = k + j - i;
		const a = src[i + 3] * (1 - fx) * (1 - fy);
		const b = src[j + 3] * fx * (1 - fy);
		const c = src[k + 3] * (1 - fx) * fy;
		const d = src[l + 3] * fx * fy;
		const alpha = a + b + c + d;
		if (alpha < 0.5) return;
		for (let ch = 0; ch < 3; ch++)
			dst[dest + ch] =
				(src[i + ch] * a +
					src[j + ch] * b +
					src[k + ch] * c +
					src[l + ch] * d) /
				alpha;
		dst[dest + 3] = alpha;
	}

	function triangle(
		a: Point,
		b: Point,
		c: Point,
		sa: Point,
		sb: Point,
		sc: Point,
	) {
		const bx = b[0] - a[0];
		const by = b[1] - a[1];
		const cx = c[0] - a[0];
		const cy = c[1] - a[1];
		const det = bx * cy - by * cx;
		if (det <= 0) return;
		const xmin = Math.max(ox, Math.floor(Math.min(a[0], b[0], c[0])));
		const xmax = Math.min(or, Math.ceil(Math.max(a[0], b[0], c[0])));
		const ymin = Math.max(oy, Math.floor(Math.min(a[1], b[1], c[1])));
		const ymax = Math.min(ob, Math.ceil(Math.max(a[1], b[1], c[1])));
		for (let y = ymin; y < ymax; y++) {
			const dy = y + 0.5 - a[1];
			for (let x = xmin; x < xmax; x++) {
				const dx = x + 0.5 - a[0];
				const wb = (dx * cy - dy * cx) / det;
				const wc = (bx * dy - by * dx) / det;
				if (wb < -1e-8 || wc < -1e-8 || wb + wc > 1 + 1e-8) continue;
				sample(
					sa[0] + wb * (sb[0] - sa[0]) + wc * (sc[0] - sa[0]),
					sa[1] + wb * (sb[1] - sa[1]) + wc * (sc[1] - sa[1]),
					((y - oy) * dw + x - ox) * 4,
				);
			}
		}
	}

	function cuts(
		start: number,
		end: number,
		step: number,
		split: readonly number[] = [],
	) {
		const set = new Set([
			start,
			end,
			...split.filter((x) => x > start && x < end),
		]);
		for (let x = start + step; x < end; x += step) set.add(x);
		return [...set].sort((a, b) => a - b);
	}
	// Respect the authored cage boundaries, so a triangle cannot straddle a pinned edge.
	const xCuts = cuts(sx, sr, stepX, knots?.x);
	const yCuts = cuts(sy, sb, stepY, knots?.y);
	return (map: (x: number, y: number) => Point) => {
		dst.fill(0);
		for (let i = 0; i < yCuts.length - 1; i++) {
			const y = yCuts[i];
			const next = yCuts[i + 1];
			let topL = map(sx, y);
			let botL = map(sx, next);
			for (let j = 0; j < xCuts.length - 1; j++) {
				const x = xCuts[j];
				const end = xCuts[j + 1];
				const topR = map(end, y);
				const botR = map(end, next);
				triangle(topL, topR, botL, [x, y], [end, y], [x, next]);
				triangle(topR, botR, botL, [end, y], [end, next], [x, next]);
				topL = topR;
				botL = botR;
			}
		}
		ctx.putImageData(result, ox, oy);
	};
}
