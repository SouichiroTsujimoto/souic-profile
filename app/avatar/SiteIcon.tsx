import Image from "next/image";
import styles from "./home.module.css";

/** 記事が載っているサイトのアイコン */
const SITE_ICONS: Record<string, string> = {
	"unagi.wuhu1s.land": "/icons/sites/unagi.wuhu1s.land.webp",
	"zenn.dev": "/icons/sites/zenn.dev.webp",
	"blog.kmc.gr.jp": "/icons/sites/blog.kmc.gr.jp.webp",
	"techblog.lycorp.co.jp": "/icons/sites/techblog.lycorp.co.jp.webp",
};

/** 登録していないサイトでは、そのサイトの favicon.ico をそのまま使う */
export default function SiteIcon({ url }: { url: string }) {
	const { origin, hostname } = new URL(url);
	const known = SITE_ICONS[hostname];
	if (known === undefined) {
		return (
			<img
				src={`${origin}/favicon.ico`}
				alt=""
				width={16}
				height={16}
				loading="lazy"
				className={styles.icon}
			/>
		);
	}
	return (
		<Image
			src={known}
			alt=""
			width={16}
			height={16}
			className={styles.icon}
		/>
	);
}
