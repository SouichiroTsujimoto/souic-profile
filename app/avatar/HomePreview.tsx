"use client";

import Image from "next/image";
import styles from "./home.module.css";
import { useImageRatio } from "./imageRatio";

function PreviewImage({ src }: { src: string }) {
	const { style, onLoad } = useImageRatio(src);
	return (
		<Image
			src={src}
			alt=""
			width={600}
			height={400}
			sizes="310px"
			style={style}
			onLoad={onLoad}
		/>
	);
}

/** リンクに触れているあいだ、線の向こうからせり上がる画像。リンクと同じ li の中に置く */
export default function HomePreview({
	src,
	emoji,
}: { src?: string; emoji?: string }) {
	if (src === undefined && emoji === undefined) return null;
	return (
		<span className={styles.shot} aria-hidden="true" data-preview="">
			{src === undefined ? (
				<span className={styles.shotEmoji}>{emoji}</span>
			) : (
				<PreviewImage src={src} />
			)}
		</span>
	);
}
