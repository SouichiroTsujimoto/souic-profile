"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./home.module.css";

/** スマホで見る作品の画像。指で横に送る。次の画像の端を見せて、続きがあると分かるようにする */
export default function PhoneImages({
	images,
	title,
}: { images: string[]; title: string }) {
	const [index, setIndex] = useState(0);
	const several = images.length > 1;

	return (
		<div className={styles.phoneImages}>
			<div
				className={styles.phoneStrip}
				data-several={several ? "" : undefined}
				onScroll={(event) => {
					const strip = event.currentTarget;
					const end = strip.scrollWidth - strip.clientWidth;
					if (end <= 0) return;
					setIndex(
						Math.round(
							(strip.scrollLeft / end) * (images.length - 1),
						),
					);
				}}
			>
				{images.map((src, position) => (
					<div key={src} className={styles.phoneImage}>
						<Image
							src={src}
							alt={`${title}の画面 ${position + 1}`}
							fill
							sizes="100vw"
							priority={false}
						/>
					</div>
				))}
			</div>
			{several ? (
				<p className={styles.phoneDots} aria-hidden="true">
					{images.map((src, position) => (
						<span
							key={src}
							data-current={position === index ? "" : undefined}
						/>
					))}
				</p>
			) : null}
		</div>
	);
}
