/**
 * 開いている小窓とブラウザの履歴をつなぐ。履歴の一件ごとに、そのとき開いていた小窓を（奥から手前の順に）覚えておく。
 * トップページの中だけの移動なので、Next.js のルーターには渡さず、ここだけで扱う
 */
type Entry = {
	/** 奥から手前への順の小窓 */
	ids: string[];
	/** 一つ前の履歴で開いていた小窓。このタブで続けて開いたときだけ分かる */
	back?: string[];
};

const KEY = "homeWindows";

export const readEntry = (): Entry | undefined => history.state?.[KEY];

/** URL を持つ中でいちばん手前の小窓。なければトップページ */
const pathOf = (ids: string[]): string =>
	ids.findLast((id) => id.startsWith("/")) ?? "/";

export function writeEntry(
	how: "push" | "replace",
	entry: Entry,
	path = pathOf(entry.ids),
): void {
	// Next.js が置いた状態も残す。なくすと「戻る」でページごと読み込み直される
	const state = { ...history.state, [KEY]: entry };
	if (how === "push") history.pushState(state, "", path);
	else history.replaceState(state, "", path);
}

export const sameIds = (a: string[], b: string[]): boolean =>
	a.length === b.length && a.every((id, index) => id === b[index]);

/** 「戻る」「進む」を、ルーターや画面遷移の演出より先に受け取る */
export function onTraverse(listener: () => void): () => void {
	const receive = (event: PopStateEvent) => {
		event.stopImmediatePropagation();
		listener();
	};
	window.addEventListener("popstate", receive, { capture: true });
	return () =>
		window.removeEventListener("popstate", receive, { capture: true });
}
