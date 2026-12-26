import { SITE_DISPLAY_NAME_JA } from "@/app/lib/siteProfile";
import styles from "./home.module.css";

export default function HomeTitle() {
	return (
		<h1 className={styles.title}>
			<span className={styles.name}>{SITE_DISPLAY_NAME_JA}</span>
			<span className={styles.reading}>tsujimoto souichiro</span>
		</h1>
	);
}
