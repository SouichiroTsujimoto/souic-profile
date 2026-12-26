/**
 * アバターの居場所。アバターは一つの入れ物（host）に描き、その入れ物ごと、線の上とプロフィールの小窓のあいだを移す。
 * 描き直さないので、表情や揺れは移動中も続く
 */
let home: HTMLElement | null = null;
let host: HTMLElement | null = null;
let slot: HTMLElement | null = null;
let trip: Animation | null = null;

const TRIP: KeyframeAnimationOptions = {
	duration: 560,
	easing: "cubic-bezier(0.35, 0.85, 0.25, 1)",
};

const place = () => slot ?? home;
const scaleIn = (parent: HTMLElement) =>
	home && home.clientWidth > 0 ? parent.clientWidth / home.clientWidth : 1;

/** 大きさは線の上での大きさのまま、置き場所に合わせて縮める */
function settle() {
	const parent = place();
	if (host === null || parent === null) return;
	host.style.transform = `scale(${scaleIn(parent)})`;
}

/** 今見えている位置と大きさから、次の居場所まで滑らかに移す */
function travel(to: HTMLElement) {
	if (host === null) return;
	const from = host.getBoundingClientRect();
	trip?.cancel();
	to.append(host);
	settle();
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

	const box = to.getBoundingClientRect();
	const scale = from.width / host.offsetWidth;
	if (!(scale > 0) || box.width === 0) return;
	trip = host.animate(
		[
			{
				transform: `translate(${from.left - box.left}px, ${from.top - box.top}px) scale(${scale})`,
			},
			{ transform: `translate(0px, 0px) scale(${scaleIn(to)})` },
		],
		TRIP,
	);
}

/** 線の上の居場所を決め、アバターの入れ物を返す */
export function settleAvatarAt(box: HTMLElement): HTMLElement {
	home = box;
	host = document.createElement("div");
	host.style.cssText =
		"position:absolute;top:0;left:0;transform-origin:0 0;pointer-events:none";
	place()?.append(host);
	return host;
}

export function resizeAvatar(size: number) {
	if (host === null) return;
	host.style.width = `${size}px`;
	host.style.height = `${size}px`;
	settle();
}

export function removeAvatar() {
	trip?.cancel();
	host?.remove();
	home = null;
	host = null;
	trip = null;
}

/** 小窓へ来てもらう。返り値で、線の上へ帰す */
export function inviteAvatar(box: HTMLElement): () => void {
	slot = box;
	travel(box);
	return () => {
		slot = null;
		if (home?.isConnected) travel(home);
	};
}
