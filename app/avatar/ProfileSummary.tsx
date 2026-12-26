import { TransitionLink } from "@/app/components/TransitionLink";
import {
	PROFILE_AFFILIATION_DSFA,
	PROFILE_AFFILIATION_KMC,
	SITE_CONTACT_EMAIL,
	SITE_DISPLAY_NAME_EN,
	SITE_DISPLAY_NAME_JA,
	SITE_PUBLIC_HANDLE,
	SITE_SIGNAL_USERNAME,
	calculateAge,
	formatProfileBirthDateJa,
	profileUniversityOneLine,
} from "@/app/lib/siteProfile";
import CopyText from "./CopyText";
import styles from "./home.module.css";

/** 小窓に出すプロフィール */
export default function ProfileSummary() {
	return (
		<>
			<dl className={styles.facts}>
				<dt>名前</dt>
				<dd>
					{SITE_DISPLAY_NAME_JA}（{SITE_DISPLAY_NAME_EN}） @
					{SITE_PUBLIC_HANDLE}
				</dd>
				<dt>生年月日</dt>
				<dd>
					{formatProfileBirthDateJa()}（{calculateAge()}歳）
				</dd>
				<dt>所属</dt>
				<dd>
					{profileUniversityOneLine()}
					<br />
					{PROFILE_AFFILIATION_DSFA}
					<br />
					{PROFILE_AFFILIATION_KMC}
				</dd>
				<dt>GitHub</dt>
				<dd>
					<a
						href="https://github.com/SouichiroTsujimoto"
						target="_blank"
						rel="noreferrer"
					>
						SouichiroTsujimoto
					</a>
				</dd>
				<dt>X</dt>
				<dd>
					<a
						href="https://x.com/wuhu1sland"
						target="_blank"
						rel="noreferrer"
					>
						@wuhu1sland
					</a>
				</dd>
				<dt>mail</dt>
				<dd>
					<CopyText
						value={SITE_CONTACT_EMAIL}
						noun="メールアドレス"
					/>
				</dd>
				<dt>Signal</dt>
				<dd>
					<CopyText
						value={SITE_SIGNAL_USERNAME}
						noun="Signal ユーザー名"
					/>
				</dd>
			</dl>
			<ul className={styles.windowLinks}>
				<li>
					<TransitionLink href="/portfolio/profile">
						プロフィールページを開く
					</TransitionLink>
				</li>
			</ul>
		</>
	);
}
