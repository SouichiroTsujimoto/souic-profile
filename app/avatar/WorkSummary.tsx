import { TransitionLink } from "@/app/components/TransitionLink";
import type { Project } from "@/app/portfolio/projects";
import WorkImage from "./WorkImage";
import styles from "./home.module.css";

function externalLinks(work: Project): { href: string; label: string }[] {
	return [
		{ href: work.siteUrl, label: "サイトを見る" },
		{ href: work.githubUrl, label: work.githubUrlText ?? "GitHub" },
		{ href: work.githubUrl2, label: work.githubUrl2Text ?? "GitHub" },
		{ href: work.docsUrl, label: work.docsUrlText ?? "ドキュメント" },
		{ href: work.movieUrl, label: "映像を見る" },
		{ href: work.installUrl, label: work.installUrlText ?? "インストール" },
		{
			href: work.installUrl2,
			label: work.installUrl2Text ?? "インストール",
		},
	].flatMap(({ href, label }) => (href ? [{ href, label }] : []));
}

/** 小窓に出す、作品の概要 */
export default function WorkSummary({ work }: { work: Project }) {
	return (
		<>
			{work.images.length > 0 ? (
				<WorkImage src={work.images[0]} title={work.title} />
			) : null}
			<p className={styles.windowText}>{work.description}</p>
			<p className={styles.windowMeta}>
				{work.year}年 / {work.technologies.join(", ")}
			</p>
			<ul className={styles.windowLinks}>
				{externalLinks(work).map(({ href, label }) => (
					<li key={href}>
						<a href={href} target="_blank" rel="noreferrer">
							{label}
						</a>
					</li>
				))}
				<li>
					<TransitionLink href={`/portfolio/${work.path}`}>
						作品ページを開く
					</TransitionLink>
				</li>
			</ul>
		</>
	);
}
