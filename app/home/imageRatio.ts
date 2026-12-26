import { useState } from "react";

/** 読み込みが済んだ画像の縦横比（幅 / 高さ）。プレビューで分かった比を、小窓を開く瞬間から使う */
const known = new Map<string, number>();
/** 分かるまでの仮の比 */
const GUESS = 1.6;

/** 画像の縦横比と、読み込みが済んだときに呼ぶもの */
export function useImageRatio(src: string) {
	const [ratio, setRatio] = useState(() => known.get(src) ?? GUESS);
	const onLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
		const { naturalWidth, naturalHeight } = event.currentTarget;
		if (naturalWidth === 0 || naturalHeight === 0) return;
		known.set(src, naturalWidth / naturalHeight);
		setRatio(naturalWidth / naturalHeight);
	};
	return {
		onLoad,
		style: { "--ratio": ratio } as React.CSSProperties,
	};
}
