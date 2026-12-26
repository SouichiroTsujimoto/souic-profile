import {
  SITE_DISPLAY_NAME_EN,
  SITE_DISPLAY_NAME_JA,
} from "@/app/lib/siteProfile";
import styles from "./home.module.css";

export default function HomeTitle() {
  return (
    <h1 className={styles.title}>
      <span className={styles.name}>{SITE_DISPLAY_NAME_JA} / wuhu1sland</span>
      <span className={styles.reading}>{SITE_DISPLAY_NAME_EN}</span>
    </h1>
  );
}
