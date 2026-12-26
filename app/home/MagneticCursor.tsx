"use client";

import { useEffect, useRef } from "react";
import styles from "./home.module.css";

/** 吸い付く相手 */
const TARGETS = "a[href], button:not(:disabled)";

/** 何も指していないときの丸 */
const DOT = { size: 16, opacity: 0.45 };
/** リンクを包むときの、文字の外側の余白と濃さ */
const HUG = { padX: 8, padY: 2, maxRadius: 10, opacity: 0.13 };
/** 枠の中に収まったボタン（data-hug="inside"）では、枠からはみ出さず、ボタンも動かさない */
const INSIDE = -4;
/** 貼り付いたまま、マウスのほうへ引っ張られる幅（px） */
const PULL = { x: 5, y: 2.5 };
/** リンクの文字は、包んでいる板の半分だけ付いていく */
const TEXT_SHARE = 0.5;

/** ばねの硬さと減衰。位置は少し行き過ぎてから落ち着く */
type Feel = readonly [stiffness: number, damping: number];
const MOVE: Feel = [540, 36];
const SHAPE: Feel = [460, 32];
const FADE: Feel = [800, 52];
const STEP = 1 / 240;

/** 行き過ぎずに止まる減衰にする */
const calm = ([stiffness]: Feel): Feel => [stiffness, 2 * Math.sqrt(stiffness)];

class Spring {
	speed = 0;
	constructor(public at: number) {}

	step(goal: number, [stiffness, damping]: Feel, dt: number) {
		this.speed +=
			((goal - this.at) * stiffness - this.speed * damping) * dt;
		this.at += this.speed * dt;
	}

	jump(to: number) {
		this.at = to;
		this.speed = 0;
	}

	near(goal: number) {
		return Math.abs(goal - this.at) < 0.01 && Math.abs(this.speed) < 0.05;
	}
}

/** 引っ張られているリンク。離れたあとも、元の位置に戻るまで持っておく */
type Tug = { x: Spring; y: Spring; shownX: number; shownY: number };

type Mode = "hidden" | "dot" | "hug";

const within = (value: number, min: number, max: number) =>
	Math.max(min, Math.min(max, value));
const px = (value: number) => `${Math.round(value * 100) / 100}px`;

function attach(page: HTMLElement, cursor: HTMLElement): () => void {
	const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const move = still ? calm(MOVE) : MOVE;
	const shape = still ? calm(SHAPE) : SHAPE;
	const fade = calm(FADE);

	const x = new Spring(0);
	const y = new Spring(0);
	const width = new Spring(DOT.size);
	const height = new Spring(DOT.size);
	const radius = new Spring(DOT.size / 2);
	const opacity = new Spring(0);
	const tugs = new Map<HTMLElement, Tug>();

	let mode: Mode = "hidden";
	let target: HTMLElement | null = null;
	const mouse = { x: 0, y: 0, inside: false };
	const last = { x: 0, y: 0 };
	let pressed = false;
	/** アバターなど、標準のカーソルの場所から始めたドラッグの途中 */
	let nativeDrag = false;
	let stale = true;
	let frame = 0;
	let before = 0;

	/** 今どこを指しているか。標準のカーソルを残した場所（つかむ、動かす）では隠れる */
	const look = () => {
		stale = false;
		target = null;
		const under = mouse.inside
			? document.elementFromPoint(mouse.x, mouse.y)
			: null;
		if (
			under === null ||
			nativeDrag ||
			getComputedStyle(under).cursor !== "none"
		) {
			mode = "hidden";
			return;
		}
		target = under.closest<HTMLElement>(TARGETS);
		mode = target === null ? "dot" : "hug";
	};

	const tick = (now: number) => {
		frame = 0;
		const dt =
			before === 0 ? 1 / 60 : Math.min((now - before) / 1000, 0.05);
		before = now;
		if (stale || target?.isConnected === false) look();

		const goal = {
			x: mouse.x,
			y: mouse.y,
			width: DOT.size,
			height: DOT.size,
			radius: DOT.size / 2,
			opacity: mode === "hidden" ? 0 : DOT.opacity,
		};
		const pull = { x: 0, y: 0 };

		if (mode === "hug" && target !== null) {
			let tug = tugs.get(target);
			if (tug === undefined) {
				tug = {
					x: new Spring(0),
					y: new Spring(0),
					shownX: 0,
					shownY: 0,
				};
				tugs.set(target, tug);
			}
			const box = target.getBoundingClientRect();
			// 引っ張ってずらした分を除いた、本来の中心
			const centerX = box.left + box.width / 2 - tug.shownX;
			const centerY = box.top + box.height / 2 - tug.shownY;
			const inside = target.dataset.hug === "inside";
			if (!still && !inside) {
				const across = (mouse.x - centerX) / (box.width / 2 || 1);
				const down = (mouse.y - centerY) / (box.height / 2 || 1);
				pull.x = within(across, -1, 1) * PULL.x;
				pull.y = within(down, -1, 1) * PULL.y;
			}
			goal.x = centerX + pull.x;
			goal.y = centerY + pull.y;
			goal.width = box.width + (inside ? INSIDE : HUG.padX) * 2;
			goal.height = box.height + (inside ? INSIDE : HUG.padY) * 2;
			goal.radius = Math.min(goal.height * 0.3, HUG.maxRadius);
			goal.opacity = HUG.opacity;
		} else {
			// 丸はマウスから遅れない。吸い付きから離れた直後の差だけを、ばねで縮める
			x.at += mouse.x - last.x;
			y.at += mouse.y - last.y;
		}
		last.x = mouse.x;
		last.y = mouse.y;

		if (pressed && mode !== "hidden") {
			goal.width -= Math.min(goal.width * 0.15, 6);
			goal.height -= Math.min(goal.height * 0.15, 6);
			goal.opacity += 0.07;
		}
		// 見えていないあいだに、出てくる場所へ先回りしておく
		if (mode === "hidden" || opacity.at < 0.01) {
			if (opacity.at < 0.01) {
				x.jump(mouse.x);
				y.jump(mouse.y);
				width.jump(DOT.size);
				height.jump(DOT.size);
				radius.jump(DOT.size / 2);
			}
		}

		const steps = Math.max(1, Math.ceil(dt / STEP));
		const part = dt / steps;
		for (let i = 0; i < steps; i++) {
			x.step(goal.x, move, part);
			y.step(goal.y, move, part);
			width.step(goal.width, shape, part);
			height.step(goal.height, shape, part);
			radius.step(goal.radius, shape, part);
			opacity.step(goal.opacity, fade, part);
			for (const [link, tug] of tugs) {
				const held = link === target;
				tug.x.step(held ? pull.x * TEXT_SHARE : 0, move, part);
				tug.y.step(held ? pull.y * TEXT_SHARE : 0, move, part);
			}
		}

		const w = Math.max(0, width.at);
		const h = Math.max(0, height.at);
		cursor.style.transform = `translate3d(${px(x.at - w / 2)}, ${px(y.at - h / 2)}, 0)`;
		cursor.style.width = px(w);
		cursor.style.height = px(h);
		cursor.style.borderRadius = px(Math.max(0, radius.at));
		cursor.style.opacity = within(opacity.at, 0, 1).toFixed(3);

		let settled = true;
		for (const [link, tug] of tugs) {
			const goalX = link === target ? pull.x * TEXT_SHARE : 0;
			const goalY = link === target ? pull.y * TEXT_SHARE : 0;
			const rests = tug.x.near(goalX) && tug.y.near(goalY);
			if (rests && link !== target) {
				link.style.translate = "";
				tugs.delete(link);
				continue;
			}
			tug.shownX = tug.x.at;
			tug.shownY = tug.y.at;
			link.style.translate = `${tug.shownX}px ${tug.shownY}px`;
			settled &&= rests;
		}
		settled &&=
			x.near(goal.x) &&
			y.near(goal.y) &&
			width.near(goal.width) &&
			height.near(goal.height) &&
			radius.near(goal.radius) &&
			opacity.near(goal.opacity);
		if (settled) before = 0;
		else frame = requestAnimationFrame(tick);
	};

	const wake = () => {
		stale = true;
		if (frame === 0) frame = requestAnimationFrame(tick);
	};
	const leave = () => {
		mouse.inside = false;
		pressed = false;
		nativeDrag = false;
		wake();
	};
	/** 指やペンでは出さない */
	const giveBack = () => {
		delete page.dataset.cursor;
		leave();
	};

	const onMove = (event: PointerEvent) => {
		if (event.pointerType !== "mouse") return giveBack();
		page.dataset.cursor = "magnetic";
		if (!mouse.inside) {
			last.x = event.clientX;
			last.y = event.clientY;
		}
		mouse.x = event.clientX;
		mouse.y = event.clientY;
		mouse.inside = true;
		wake();
	};
	const onDown = (event: PointerEvent) => {
		if (event.pointerType !== "mouse") return giveBack();
		if (event.button !== 0) return;
		look();
		pressed = true;
		nativeDrag = mode === "hidden";
		wake();
	};
	const onUp = () => {
		pressed = false;
		nativeDrag = false;
		wake();
	};
	const onOut = (event: PointerEvent) => {
		if (event.relatedTarget === null) leave();
	};

	/** キーボードで辿り始めたら、フォーカスの枠線に任せる */
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.key === "Tab") giveBack();
	};

	const ends = new AbortController();
	const watch = { capture: true, passive: true, signal: ends.signal };
	window.addEventListener("pointermove", onMove, watch);
	window.addEventListener("pointerdown", onDown, watch);
	window.addEventListener("pointerup", onUp, watch);
	window.addEventListener("pointercancel", onUp, watch);
	document.addEventListener("pointerout", onOut, watch);
	window.addEventListener("keydown", onKeyDown, watch);
	document.addEventListener("dragstart", leave, watch);
	// 小窓の開閉やスクロールで、マウスを動かさなくても下にあるものが変わる
	for (const type of ["click", "keyup", "scroll", "resize"]) {
		window.addEventListener(type, wake, watch);
	}

	return () => {
		ends.abort();
		cancelAnimationFrame(frame);
		delete page.dataset.cursor;
		for (const link of tugs.keys()) link.style.translate = "";
	};
}

/** リンクやボタンに吸い付くカーソル。マウスのときだけ現れる */
export default function MagneticCursor() {
	const cursorRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const cursor = cursorRef.current;
		const page = cursor?.parentElement;
		if (!cursor || !page) return;
		return attach(page, cursor);
	}, []);

	return <div ref={cursorRef} className={styles.cursor} aria-hidden="true" />;
}
