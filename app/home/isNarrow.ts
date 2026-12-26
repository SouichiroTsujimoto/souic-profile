/** スマホなどの狭い画面か。小窓を、動かせない中央のモーダルとして出す（境目は home.module.css と揃える） */
export const isNarrow = (): boolean =>
	window.matchMedia("(max-width: 859px)").matches;
