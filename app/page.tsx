import { BrailleSwapIcon } from "@/app/components/BrailleIcons";
import SiteShell from "@/app/components/SiteShell";
import { TransitionLink } from "@/app/components/TransitionLink";
import {
	SITE_DISPLAY_NAME_JA,
	SITE_PUBLIC_HANDLE,
	profileUniversityOneLine,
} from "@/app/lib/siteProfile";
import ArticlesGrid from "@/app/portfolio/ArticlesGrid";
import { careerEvents } from "@/app/portfolio/careerEvents";
import { projects } from "@/app/portfolio/projects";
import Image from "next/image";
import { Suspense } from "react";

const visibleProjects = projects.filter((p) => p.id !== 0);
const recentCareer = careerEvents.slice(0, 4);

export default function Page() {
	return (
		<SiteShell active="works">
			<main className="flex flex-col gap-12">
				{/* Intro header mirroring unagi home */}
				<header className="space-y-4">
					<div className="flex items-center gap-3">
						<Image
							src="/icon-a.webp"
							alt=""
							width={96}
							height={96}
							priority
							className="h-12 w-12 shrink-0 rounded-xl object-cover object-top"
						/>
						<div className="space-y-0">
							<h1 className="text-lg tracking-tight">
								Hello from{" "}
								<TransitionLink
									href="/portfolio/profile"
									className="unagi-link text-base-content"
								>
									{SITE_PUBLIC_HANDLE}
								</TransitionLink>
							</h1>
							<p className="text-base-content/55 text-[15px] leading-relaxed">
								{SITE_DISPLAY_NAME_JA} ·{" "}
								{profileUniversityOneLine()}
							</p>
						</div>
					</div>
					<ul className="about-socials" aria-label="Links">
						<li>
							<a
								href="https://github.com/SouichiroTsujimoto"
								target="_blank"
								rel="me noopener noreferrer"
								className="about-social-link"
							>
								GitHub
							</a>
						</li>
						<li>
							<a
								href="https://x.com/wuhu1sland"
								target="_blank"
								rel="me noopener noreferrer"
								className="about-social-link"
							>
								X
							</a>
						</li>
						<li>
							<a
								href="https://unagi.wuhu1s.land/"
								target="_blank"
								rel="me noopener noreferrer"
								className="about-social-link"
							>
								unagi
							</a>
						</li>
						<li>
							<TransitionLink
								href="/portfolio/profile"
								className="about-social-link"
							>
								Me
							</TransitionLink>
						</li>
					</ul>
				</header>

				{/* Works section in unagi list format */}
				<section className="space-y-6" aria-labelledby="works-title">
					<h2
						id="works-title"
						className="text-base font-semibold tracking-tight"
					>
						Works
					</h2>
					<ul className="flex flex-col gap-12">
						{visibleProjects.map((project) => (
							<li key={project.id}>
								<article className="article-braille-host group/post">
									<div className="flex items-start gap-3">
										<TransitionLink
											href={`/portfolio/${project.path}`}
											className="article-post-icon-link shrink-0 focus-visible:outline-none"
											aria-hidden="true"
											tabIndex={-1}
										>
											<BrailleSwapIcon
												seed={project.path}
											/>
										</TransitionLink>
										<div className="min-w-0 flex-1 space-y-2">
											<TransitionLink
												href={`/portfolio/${project.path}`}
												className="block space-y-2 focus-visible:outline-none"
											>
												<h3 className="text-[15px] font-medium leading-snug tracking-tight group-hover/post:underline group-focus-visible/post:underline">
													{project.title}
												</h3>
												<time className="block text-base-content/45 text-sm">
													{project.year}
												</time>
												<p className="text-base-content/55 line-clamp-2 text-[15px] leading-relaxed">
													{project.description.replace(
														/\n+/g,
														" ",
													)}
												</p>
											</TransitionLink>
											{project.technologies.length > 0 ? (
												<ul className="flex flex-wrap gap-2">
													{project.technologies.map(
														(tech) => (
															<li
																key={`${project.id}-${tech}`}
															>
																<span className="unagi-badge">
																	{tech}
																</span>
															</li>
														),
													)}
												</ul>
											) : null}
										</div>
									</div>
								</article>
							</li>
						))}
					</ul>
				</section>

				{/* Compact Career preview */}
				<section className="space-y-6" aria-labelledby="career-title">
					<div className="flex items-baseline justify-between gap-4">
						<h2
							id="career-title"
							className="text-base font-semibold tracking-tight"
						>
							Career
						</h2>
						<TransitionLink
							href="/portfolio/career"
							className="text-sm text-base-content/45 hover:text-base-content hover:underline transition-colors"
						>
							すべて見る
						</TransitionLink>
					</div>
					<ul className="flex flex-col gap-6">
						{recentCareer.map((event) => (
							<li
								key={`${event.date}-${event.title}`}
								className="flex items-baseline gap-4"
							>
								<time className="shrink-0 font-mono text-sm tabular-nums text-base-content/45">
									{event.date}
								</time>
								<div className="min-w-0 space-y-1">
									{event.link ? (
										<a
											href={event.link}
											target="_blank"
											rel="noopener noreferrer"
											className="unagi-link text-[15px] font-medium leading-snug tracking-tight"
										>
											<span aria-hidden="true">
												{event.icon}
											</span>{" "}
											{event.title}
										</a>
									) : (
										<p className="text-[15px] font-medium leading-snug tracking-tight">
											<span aria-hidden="true">
												{event.icon}
											</span>{" "}
											{event.title}
										</p>
									)}
									{event.description ? (
										<p className="text-base-content/55 text-[15px] leading-relaxed">
											{event.description}
										</p>
									) : null}
								</div>
							</li>
						))}
					</ul>
				</section>

				{/* Articles section in unagi list format */}
				<Suspense fallback={null}>
					<ArticlesGrid />
				</Suspense>
			</main>
		</SiteShell>
	);
}
