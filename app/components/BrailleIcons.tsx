"use client";

import { useCopyWithFeedback } from "@/app/hooks/useCopyWithFeedback";
import { glyphGrid, glyphScrollFrames, noiseGrid } from "@/app/lib/braille";
import { useEffect, useMemo, useRef, useState } from "react";

const BRAND_DOTS = glyphGrid("brand").on;
const ARROW_UP_DOTS = glyphGrid("arrow-up").on;
const SHARE_DOTS = glyphGrid("share").on;
const ARROW_RIGHT_FRAMES = glyphScrollFrames("arrow-right");

const DOT_INDICES = Array.from({ length: 25 }, (_, i) => i);

/** 5x5 braille mark used beside the site name in the top-left header. */
export function SiteBrandMark() {
	return (
		<span
			className="site-brand-mark dot-cascade size-5x5"
			aria-hidden="true"
		>
			<span className="dot-grid-face">
				{DOT_INDICES.map((i) => (
					<span
						key={i}
						className={
							BRAND_DOTS[i] ? "braille-dot is-on" : "braille-dot"
						}
						style={{ "--i": i } as React.CSSProperties}
					/>
				))}
			</span>
		</span>
	);
}

/** Fixed bottom-right 5x5 braille arrow-up cascade button. */
export function BackToTopButton() {
	const handleClick = () => {
		window.scrollTo({
			top: 0,
			behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
				.matches
				? "auto"
				: "smooth",
		});
	};

	return (
		<button
			type="button"
			onClick={handleClick}
			className="back-to-top dot-cascade size-5x5"
			aria-label="ページトップへ戻る"
		>
			<span className="dot-grid-face" aria-hidden="true">
				{DOT_INDICES.map((i) => (
					<span
						key={i}
						className={
							ARROW_UP_DOTS[i]
								? "braille-dot is-on"
								: "braille-dot"
						}
						style={{ "--i": i } as React.CSSProperties}
					/>
				))}
			</span>
		</button>
	);
}

/**
 * 5x5 deterministic FNV-1a noise <-> scrolling golden arrow-right swap icon.
 * Animates automatically while the nearest `.article-braille-host` ancestor is hovered or focused.
 */
export function BrailleSwapIcon({ seed }: { seed: string }) {
	const hostRef = useRef<HTMLSpanElement | null>(null);
	const [frameIndex, setFrameIndex] = useState(0);
	const pattern = useMemo(() => noiseGrid(seed, 5, 5).on, [seed]);

	useEffect(() => {
		const el = hostRef.current;
		if (!el) return;
		const parent = el.closest(".article-braille-host");
		if (!parent) return;

		let delayTimer: ReturnType<typeof setTimeout> | null = null;
		let intervalTimer: ReturnType<typeof setInterval> | null = null;

		const stop = () => {
			if (delayTimer) {
				clearTimeout(delayTimer);
				delayTimer = null;
			}
			if (intervalTimer) {
				clearInterval(intervalTimer);
				intervalTimer = null;
			}
			setFrameIndex(0);
		};

		const start = () => {
			stop();
			if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
				return;
			}
			delayTimer = setTimeout(() => {
				let idx = 0;
				intervalTimer = setInterval(() => {
					idx = (idx + 1) % ARROW_RIGHT_FRAMES.length;
					setFrameIndex(idx);
				}, 110);
			}, 160);
		};

		const onFocusOut = (ev: Event) => {
			const fe = ev as FocusEvent;
			if (!parent.contains(fe.relatedTarget as Node | null)) {
				stop();
			}
		};

		parent.addEventListener("pointerenter", start);
		parent.addEventListener("pointerleave", stop);
		parent.addEventListener("focusin", start);
		parent.addEventListener("focusout", onFocusOut);

		return () => {
			stop();
			parent.removeEventListener("pointerenter", start);
			parent.removeEventListener("pointerleave", stop);
			parent.removeEventListener("focusin", start);
			parent.removeEventListener("focusout", onFocusOut);
		};
	}, []);

	const activeArrow = ARROW_RIGHT_FRAMES[frameIndex];

	return (
		<span ref={hostRef} className="article-braille-swap" aria-hidden="true">
			<span className="dot-swap-face">
				<span className="dot-swap-a">
					<span className="dot-grid-face">
						{DOT_INDICES.map((i) => (
							<span
								key={i}
								className={
									pattern[i]
										? "braille-dot is-on"
										: "braille-dot"
								}
							/>
						))}
					</span>
				</span>
				<span className="dot-swap-b">
					<span className="dot-grid-face">
						{DOT_INDICES.map((i) => (
							<span
								key={i}
								className={
									activeArrow[i]
										? "braille-dot is-on"
										: "braille-dot"
								}
							/>
						))}
					</span>
				</span>
			</span>
		</span>
	);
}

/** 5x5 noise <-> share-tray button from unagi's article header. */
export function BrailleShareButton({
	seed,
	title,
}: {
	seed: string;
	title: string;
}) {
	const pattern = useMemo(() => noiseGrid(seed, 5, 5).on, [seed]);
	const { copy, copiedKey, liveMessage } = useCopyWithFeedback();

	const handleShare = () => {
		const url = typeof window !== "undefined" ? window.location.href : "";
		if (!url) return;
		copy("share", url, `${title} のURLをコピーしました`);
	};

	return (
		<div className="article-share shrink-0 self-center">
			<div className="article-share-wrap">
				<button
					type="button"
					onClick={handleShare}
					className="article-braille-host article-share-btn"
					aria-label="URLをコピーして共有"
				>
					<span className="article-braille-swap" aria-hidden="true">
						<span className="dot-swap-face">
							<span className="dot-swap-a">
								<span className="dot-grid-face">
									{DOT_INDICES.map((i) => (
										<span
											key={i}
											className={
												pattern[i]
													? "braille-dot is-on"
													: "braille-dot"
											}
										/>
									))}
								</span>
							</span>
							<span className="dot-swap-b">
								<span className="dot-grid-face">
									{DOT_INDICES.map((i) => (
										<span
											key={i}
											className={
												SHARE_DOTS[i]
													? "braille-dot is-on"
													: "braille-dot"
											}
										/>
									))}
								</span>
							</span>
						</span>
					</span>
				</button>
				{copiedKey === "share" ? (
					<span className="article-share-bubble" aria-hidden="true">
						URLをコピーしました
					</span>
				) : null}
				<span className="sr-only" aria-live="polite">
					{liveMessage}
				</span>
			</div>
		</div>
	);
}
