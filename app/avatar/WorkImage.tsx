"use client";

import Image from "next/image";
import { useWindows } from "./HomeWindows";
import styles from "./home.module.css";
import { useImageRatio } from "./imageRatio";
import { visibleImage } from "./morphImage";

type Props = { src: string; title: string };

/** 画像だけの小窓の中身。もう一度押すと閉じる */
function LargeImage({ src, title, id }: Props & { id: string }) {
	const { close } = useWindows();
	const { style, onLoad } = useImageRatio(src);
	return (
		<button
			type="button"
			className={styles.largeImage}
			aria-label="画像を閉じる"
			onClick={() => close(id)}
		>
			<Image
				src={src}
				alt={`${title}の画面`}
				width={2000}
				height={1250}
				sizes="92vw"
				style={style}
				onLoad={onLoad}
				data-morph-target=""
			/>
		</button>
	);
}

/** 作品の小窓の画像。切らずに全体を収め、押すと画像だけの小窓で大きく見せる */
export default function WorkImage({ src, title }: Props) {
	const { open } = useWindows();
	const { style, onLoad } = useImageRatio(src);
	const id = `image:${src}`;

	return (
		<button
			type="button"
			className={styles.windowImage}
			aria-label={`${title}の画像を拡大`}
			aria-haspopup="dialog"
			onClick={(event) =>
				open({
					id,
					title: `${title} - 画像`,
					body: <LargeImage src={src} title={title} id={id} />,
					kind: "image",
					opener: event.currentTarget,
					from: visibleImage(
						event.currentTarget.querySelector("img"),
					),
				})
			}
		>
			<Image
				src={src}
				alt={`${title}の画面`}
				width={1040}
				height={650}
				sizes="(max-width: 600px) 92vw, 520px"
				style={style}
				onLoad={onLoad}
				data-morph-target=""
			/>
		</button>
	);
}
