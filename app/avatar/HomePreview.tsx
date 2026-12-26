import Image from "next/image";
import styles from "./home.module.css";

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
				<Image
					src={src}
					alt=""
					width={600}
					height={400}
					sizes="300px"
				/>
			)}
		</span>
	);
}
