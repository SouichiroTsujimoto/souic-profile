import HomeScrollOnPortfolioReturn from "@/app/components/HomeScrollOnPortfolioReturn";
import SaveHomeScrollBeforePortfolioNav from "@/app/components/SaveHomeScrollBeforePortfolioNav";
import ThemeToggle from "@/app/components/ThemeToggle";
import { TransitionLink } from "@/app/components/TransitionLink";
import { PORTFOLIO_SECTION_ID } from "@/app/lib/homePortfolioNav";
import { SITE_PUBLIC_HANDLE } from "@/app/lib/siteProfile";
import { getArticles } from "@/app/portfolio/lib/fetchArticles";
import { projects } from "@/app/portfolio/projects";
import Image from "next/image";
import { Suspense } from "react";
import HomeAvatar from "./HomeAvatar";
import HomePreview from "./HomePreview";
import HomeTitle from "./HomeTitle";
import WorkList from "./WorkList";
import styles from "./home.module.css";

/** id 0 は一覧に出さない空の項目 */
const works = projects.filter((project) => project.id !== 0);

const articleMonth = (iso: string): string => {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}`;
};

export default async function HomePage() {
	const articles = await getArticles();

	return (
		<main className={styles.page}>
			<SaveHomeScrollBeforePortfolioNav />
			<Suspense fallback={null}>
				<HomeScrollOnPortfolioReturn />
			</Suspense>
			<ThemeToggle />

			<div className={styles.sheet}>
				<header className={styles.header}>
					<HomeTitle />
					<ul className={styles.list}>
						<li>
							<TransitionLink href="/portfolio/profile">
								プロフィール
							</TransitionLink>
						</li>
						<li>
							<TransitionLink href="/portfolio/career">
								経歴
							</TransitionLink>
						</li>
					</ul>
				</header>

				<section
					id={PORTFOLIO_SECTION_ID}
					className={styles.works}
					aria-labelledby="home-works"
				>
					<h2 id="home-works" className={styles.heading}>
						- Works;
					</h2>
					<WorkList works={works} />
				</section>

				<HomeAvatar />

				<ul className={styles.accounts}>
					<li>
						GitHub{" "}
						<a
							href="https://github.com/SouichiroTsujimoto"
							target="_blank"
							rel="noreferrer"
						>
							SouichiroTsujimoto
						</a>
					</li>
					<li>
						X{" "}
						<a
							href="https://x.com/wuhu1sland"
							target="_blank"
							rel="noreferrer"
						>
							{SITE_PUBLIC_HANDLE}
						</a>
					</li>
				</ul>

				<div className={styles.ground} />

				<aside className={styles.aside}>
					<p className={styles.count}>
						<b>{works.length}</b> Works
						{articles.length > 0 ? (
							<>
								{" "}
								/ <b>{articles.length}</b> Articles
							</>
						) : null}
					</p>
					<a
						className={styles.banner}
						href="https://unagi.wuhu1s.land/"
						target="_blank"
						rel="noreferrer"
					>
						<Image
							src="/banner-eyes.webp"
							alt=""
							width={128}
							height={40}
						/>
						<span>unagi</span>
					</a>
					<p className={styles.caption}>技術ブログもやっています</p>
				</aside>

				{articles.length > 0 ? (
					<section
						className={styles.articles}
						aria-labelledby="home-articles"
					>
						<h2 id="home-articles" className={styles.heading}>
							- Articles;
						</h2>
						<ul className={styles.list}>
							{articles.map((article) => (
								<li key={article.url}>
									<a
										href={article.url}
										target="_blank"
										rel="noreferrer"
									>
										{article.title}
									</a>
									<span className={styles.date}>
										{articleMonth(article.publishedAt)}
									</span>
									<HomePreview
										src={article.thumbnailUrl}
										emoji={article.emoji}
									/>
								</li>
							))}
						</ul>
					</section>
				) : null}
			</div>
		</main>
	);
}
