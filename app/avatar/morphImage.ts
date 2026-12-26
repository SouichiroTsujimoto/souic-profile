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
	if (risen < 1) return;
	const shown = { ...box, height: Math.min(box.height, risen) };
	return mostlyCovered(shown) ? undefined : shown;
}

/** 開いている小窓にほとんど隠れているか */
function mostlyCovered(box: MorphFrom): boolean {
	const area = box.width * box.height;
	return [...document.querySelectorAll("dialog[open]")].some((dialog) => {
		const over = dialog.getBoundingClientRect();
		const width =
			Math.min(over.right, box.left + box.width) -
			Math.max(over.left, box.left);
		const height =
			Math.min(over.bottom, box.top + box.height) -
			Math.max(over.top, box.top);
		return width > 0 && height > 0 && width * height > area / 2;
	});
}

type Box = Omit<MorphFrom, "src">;
const keyframe = (box: Box): Keyframe => ({
	left: `${box.left}px`,
	top: `${box.top}px`,
	width: `${box.width}px`,
	height: `${box.height}px`,
});

/** 移動中の画像。着いた先の画像ごとに一つ */
const flights = new Map<
	HTMLImageElement,
	{ flying: HTMLImageElement; land: () => void }
>();

/** 画像を、行き先の画像の位置と大きさまで飛ばす。行き先は、着くまで隠しておく */
function fly(
	from: MorphFrom,
	target: HTMLImageElement,
	className: string,
): Animation | undefined {
	const page = target.closest("main");
	if (!page) return;
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	flights.get(target)?.land();

	const flying = document.createElement("img");
	flying.src = from.src;
	flying.alt = "";
	flying.className = className;
	page.append(flying);
	target.style.visibility = "hidden";

	const animation = flying.animate(
		[keyframe(from), keyframe(target.getBoundingClientRect())],
		MOVE,
	);
	const land = () => {
		flights.delete(target);
		animation.onfinish = null;
		animation.cancel();
		target.style.visibility = "";
		flying.remove();
	};
	animation.onfinish = land;
	flights.set(target, { flying, land });
	return animation;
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
	if (!target) return;
	const animation = fly(from, target, className);
	if (!animation) return;
	// 小窓用の大きな画像が届くまでは、もう読み込んであるプレビューを敷いておく
	target.style.background = `url("${from.src}") top / cover no-repeat`;
	// 途中で小窓を動かし始めたら、追いかけずにすぐ収める
	const hurry = () => flights.get(target)?.land();
	frame.addEventListener("pointerdown", hurry, { once: true });

	return () => {
		frame.removeEventListener("pointerdown", hurry);
		flights.get(target)?.land();
	};
}

/** 画像だけの小窓を閉じる直前に呼ぶ。大きな画像を、押した元の画像まで戻す */
export function morphBack(
	frame: Element,
	opener: HTMLElement,
	className: string,
): void {
	const large = frame.querySelector<HTMLImageElement>("[data-morph-target]");
	const small = opener.isConnected ? opener.querySelector("img") : null;
	if (!large || !small) return;
	// そのあいだに別の画像へ切り替えていたら、戻る先がない
	if (large.dataset.image !== small.dataset.image) return;
	// まだ開く途中なら、飛んでいる画像の今の位置から引き返す
	const from = visibleImage(flights.get(large)?.flying ?? large);
	if (from) fly(from, small, className);
}
