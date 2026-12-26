/** 小窓を開く直前に見えていた画像と、その見えていた範囲 */
export type MorphFrom = {
	src: string;
	left: number;
	top: number;
	width: number;
	height: number;
};

const MOVE: KeyframeAnimationOptions = {
	duration: 420,
	easing: "cubic-bezier(0.3, 0.9, 0.25, 1)",
	fill: "forwards",
};

/** 見えている画像の、今の位置と大きさ。見えていなければ undefined */
export function visibleImage(
	image: HTMLImageElement | null | undefined,
): MorphFrom | undefined {
	if (!image?.complete || image.naturalWidth === 0) return;
	if (getComputedStyle(image).visibility !== "visible") return;
	const { left, top, width, height } = image.getBoundingClientRect();
	if (width === 0 || height === 0) return;
	return { src: image.currentSrc, left, top, width, height };
}

/** リンクの隣で見えているプレビュー画像 */
export function visiblePreview(link: HTMLElement): MorphFrom | undefined {
	const frame = link.closest("li")?.querySelector("[data-preview]");
	const box = visibleImage(frame?.querySelector("img"));
	if (!frame || !box) return;
	// せり上がる途中なら、線より上に出ている分だけ
	const risen = frame.getBoundingClientRect().bottom - box.top;
	return risen < 1
		? undefined
		: { ...box, height: Math.min(box.height, risen) };
}

/**
 * 開く前に見えていた画像を、小窓の中の画像の位置と大きさまで動かす。縦横比が同じなので、
 * 枠の大きさを変えるだけで見え方がつながる。返り値は後始末
 */
export function morphInto(
	frame: HTMLElement,
	from: MorphFrom,
	className: string,
): (() => void) | undefined {
	const target = frame.querySelector<HTMLImageElement>("[data-morph-target]");
	const page = frame.closest("main");
	if (!target || !page) return;
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

	// 小窓用の大きな画像が届くまでは、もう読み込んであるプレビューを敷いておく
	target.style.background = `url("${from.src}") top / cover no-repeat`;

	const flying = document.createElement("img");
	flying.src = from.src;
	flying.alt = "";
	flying.className = className;
	page.append(flying);
	target.style.visibility = "hidden";

	const to = target.getBoundingClientRect();
	const keyframe = (box: Omit<MorphFrom, "src">): Keyframe => ({
		left: `${box.left}px`,
		top: `${box.top}px`,
		width: `${box.width}px`,
		height: `${box.height}px`,
	});
	const animation = flying.animate([keyframe(from), keyframe(to)], MOVE);
	const land = () => {
		target.style.visibility = "";
		flying.remove();
	};
	animation.onfinish = land;
	// 途中で小窓を動かし始めたら、追いかけずにすぐ収める
	const hurry = () => animation.finish();
	frame.addEventListener("pointerdown", hurry, { once: true });

	return () => {
		frame.removeEventListener("pointerdown", hurry);
		animation.cancel();
		land();
	};
}
