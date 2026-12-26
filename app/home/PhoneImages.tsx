"use client";

import Image from "next/image";
import styles from "./home.module.css";
import { useImageRatio } from "./imageRatio";

function PhoneImage({ src, title }: { src: string; title: string }) {
	const { style, onLoad } = useImageRatio(src);
	return (
		<Image
			src={src}
			alt={`${title}の画面`}
			width={1040}
			height={650}
			sizes="100vw"
			style={style}
			onLoad={onLoad}
		/>
	);
}

/** スマホで見る作品の画像。何枚もあるときは横に並べ、指で送る */
export default function PhoneImages({
	images,
	title,
}: { images: string[]; title: string }) {
	return (
		<div
			className={styles.phoneImages}
			data-several={images.length > 1 ? "" : undefined}
		>
			{images.map((src) => (
				<PhoneImage key={src} src={src} title={title} />
			))}
		</div>
	);
}
