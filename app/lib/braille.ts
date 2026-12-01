// Deterministic 5x5 braille / dot-matrix generator ported from SouichiroTsujimoto/unagi.

export interface DotGrid {
	cols: number;
	rows: number;
	on: boolean[];
}

export type GlyphName =
	| "brand"
	| "arrow-right"
	| "arrow-up"
	| "arrow-left"
	| "share"
	| "check";

const GLYPH_PATTERNS: Record<GlyphName, string> = {
	// Hollow circle / spiral 5x5 from unagi internal/web/layout/site_brand.go
	brand: ".###.#...#..##..#.....###",
	"arrow-right": "..#.....#.#####...#...#..",
	"arrow-up": "..#...###.#.#.#..#....#..",
	"arrow-left": "..#...#...#####.#.....#..",
	share: ".####...##..#.#.#..##....",
	check: "....#...#.#.#...#........",
};

/** FNV-1a 32-bit hash matching Go's hash/fnv.New32a() in unagi/internal/braille. */
export function seedHash(seed: string): number {
	let hash = 0x811c9dc5;
	const bytes = new TextEncoder().encode(seed);
	for (const b of bytes) {
		hash ^= b;
		hash = Math.imul(hash, 0x01000193) >>> 0;
	}
	return hash >>> 0;
}

/** Deterministic pseudo-random 5x5 dot grid (~45% on), identical to unagi. */
export function noiseGrid(seed: string, cols = 5, rows = 5): DotGrid {
	const on: boolean[] = new Array(cols * rows);
	let hash = seedHash(seed);
	for (let i = 0; i < on.length; i++) {
		hash = (Math.imul(hash, 16777619) + i * 97 + 0x9e3779b9) >>> 0;
		on[i] = ((hash >>> 16) & 0xff) > 140;
	}
	return { cols, rows, on };
}

export function glyphGrid(name: GlyphName): DotGrid {
	const pattern = GLYPH_PATTERNS[name];
	const on: boolean[] = new Array(25);
	for (let i = 0; i < 25; i++) {
		on[i] = pattern[i] === "#";
	}
	return { cols: 5, rows: 5, on };
}

/**
 * Shifts a 5x5 glyph one column right each frame on a looping strip with a 1-col gap.
 * Matches unagi's GlyphScrollFrames("arrow-right", 5, 5, 0).
 */
export function glyphScrollFrames(name: GlyphName): boolean[][] {
	const cols = 5;
	const rows = 5;
	const period = cols + 1;
	const base = glyphGrid(name);
	const frames: boolean[][] = [];
	for (let i = 0; i < period; i++) {
		const frame: boolean[] = new Array(cols * rows).fill(false);
		const shift = i % period;
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < cols; x++) {
				const src = (((x - shift) % period) + period) % period;
				if (src >= cols) continue;
				frame[y * cols + x] = base.on[y * cols + src];
			}
		}
		frames.push(frame);
	}
	return frames;
}
