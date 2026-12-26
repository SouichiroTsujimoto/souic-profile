"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { useWindows } from "./HomeWindows";
import styles from "./home.module.css";
import { useImageRatio } from "./imageRatio";
import { visibleImage } from "./morphImage";

type Props = { src: string; title: string };

/** 画像だけの小窓の中身。もう一度押すと閉じる */
function LargeImage({ src, title, id }: Props & { id: string }) {
	const { close } = useWindows();
	const { style, onLoad } = useImageRatio(src);
	const buttonRef = useRef<HTMLButtonElement>(null);

	// 狭い画面では小窓からはみ出す大きさなので、左右の中央から見せる
	useLayoutEffect(() => {
		const body = buttonRef.current?.parentElement;
		if (body) body.scrollLeft = (body.scrollWidth - body.clientWidth) / 2;
	}, []);

	return (
		<button
			ref={buttonRef}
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
				data-image={src}
			/>
		</button>
	);
}

/** 選ぶための小さな画像 */
function Thumb({
	src,
	label,
	chosen,
	onChoose,
}: {
	src: string;
	label: string;
	chosen: boolean;
	/** 大きいほうが届くまで敷いておけるよう、読み込み済みの小さな画像も渡す */
	onChoose: (thumb: string | undefined) => void;
}) {
	// 縦横比を先に知っておき、切り替えた瞬間から正しい形で出す
	const { onLoad } = useImageRatio(src);
	return (
		<button
			type="button"
			className={styles.thumb}
			aria-label={label}
			aria-pressed={chosen}
			data-hug="inside"
			onClick={(event) =>
				onChoose(event.currentTarget.querySelector("img")?.currentSrc)
			}
		>
			<Image
				src={src}
				alt=""
				width={160}
				height={100}
				sizes="80px"
				onLoad={onLoad}
			/>
		</button>
	);
}

function MainImage({
	src,
	title,
	thumb,
}: Props & { thumb: string | undefined }) {
	const { style, onLoad } = useImageRatio(src);
	return (
		<Image
			src={src}
			alt={`${title}の画面`}
			width={1040}
			height={650}
			sizes="(max-width: 600px) 92vw, 520px"
			style={
				thumb
					? {
							...style,
							background: `url("${thumb}") center / cover`,
						}
					: style
			}
			onLoad={onLoad}
			data-morph-target=""
			data-image={src}
		/>
	);
}

/**
 * 作品の小窓の画像。切らずに全体を収め、押すと画像だけの小窓で大きく見せる。
 * 何枚もあるときは、下の小さな画像で切り替える
 */
export default function WorkImages({
	images,
	title,
}: { images: string[]; title: string }) {
	const { open } = useWindows();
	const [shown, setShown] = useState<{ src: string; thumb?: string }>({
		src: images[0],
	});
	const { src } = shown;
	const several = images.length > 1;
	const id = `image:${src}`;

	return (
		<div className={styles.gallery}>
			<button
				type="button"
				className={styles.windowImage}
				data-several={several ? "" : undefined}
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
				<MainImage
					key={src}
					src={src}
					title={title}
					thumb={shown.thumb}
				/>
			</button>
			{several ? (
				<div className={styles.thumbs}>
					{images.map((image, index) => (
						<Thumb
							key={image}
							src={image}
							label={`${title}の画像 ${index + 1} / ${images.length}`}
							chosen={image === src}
							onChoose={(thumb) =>
								setShown({ src: image, thumb })
							}
						/>
					))}
				</div>
			) : null}
		</div>
	);
}
