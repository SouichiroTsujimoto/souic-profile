import { BrailleSwapIcon } from "@/app/components/BrailleIcons";
import type { Article, ArticlePlatform } from "./articles";
import { getArticles } from "./lib/fetchArticles";

const PLATFORM_LABEL: Record<ArticlePlatform, string> = {
	zenn: "Zenn",
	unagi: "unagi",
	qiita: "Qiita",
	note: "note",
	blog: "Blog",
};

const formatDate = (iso: string): string => {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return "";
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function ArticleRow({ article }: { article: Article }) {
	const dateText = formatDate(article.publishedAt);
	return (
		<li>
			<article className="article-braille-host group/post">
				<div className="flex items-start gap-3">
					<a
						href={article.url}
						target="_blank"
						rel="noopener noreferrer"
						className="article-post-icon-link shrink-0 focus-visible:outline-none"
						tabIndex={-1}
					>
						<span className="sr-only">{article.title}</span>
						<BrailleSwapIcon seed={article.url} />
					</a>
					<div className="min-w-0 flex-1 space-y-2">
						<a
							href={article.url}
							target="_blank"
							rel="noopener noreferrer"
							className="block space-y-2 focus-visible:outline-none"
						>
							<h3 className="text-[15px] font-medium leading-snug tracking-tight group-hover/post:underline group-focus-visible/post:underline">
								{article.emoji ? (
									<>
										<span aria-hidden="true">
											{article.emoji}
										</span>{" "}
									</>
								) : null}
								{article.title}
							</h3>
							{dateText ? (
								<time
									className="block text-base-content/45 text-sm"
									dateTime={article.publishedAt}
								>
									{dateText}
								</time>
							) : null}
						</a>
						<ul className="flex flex-wrap gap-2">
							<li>
								<span className="unagi-badge">
									{PLATFORM_LABEL[article.platform]}
								</span>
							</li>
							{typeof article.likes === "number" &&
							article.likes > 0 ? (
								<li>
									<span className="unagi-badge">
										♥ {article.likes}
									</span>
								</li>
							) : null}
						</ul>
					</div>
				</div>
			</article>
		</li>
	);
}

export default async function ArticlesGrid() {
	const articles = await getArticles();

	if (articles.length === 0) return null;

	return (
		<section className="space-y-6" aria-labelledby="articles-title">
			<div className="flex items-baseline justify-between gap-4">
				<h2
					id="articles-title"
					className="text-base font-semibold tracking-tight"
				>
					Articles
				</h2>
				<a
					href="https://unagi.wuhu1s.land/"
					target="_blank"
					rel="noopener noreferrer"
					className="text-sm text-base-content/45 hover:text-base-content hover:underline transition-colors"
				>
					unagi.wuhu1s.land
				</a>
			</div>
			<ul className="flex flex-col gap-12">
				{articles.map((article) => (
					<ArticleRow key={article.url} article={article} />
				))}
			</ul>
		</section>
	);
}
