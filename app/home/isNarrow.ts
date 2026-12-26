/** スマホなどの狭い画面か。項目を小窓ではなく全画面で開く（境目は home.module.css と揃える） */
export const isNarrow = (): boolean =>
	window.matchMedia("(max-width: 859px)").matches;
