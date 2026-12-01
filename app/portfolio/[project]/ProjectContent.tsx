"use client";

import { BrailleShareButton } from "@/app/components/BrailleIcons";
import SiteShell from "@/app/components/SiteShell";
import { TransitionLink } from "@/app/components/TransitionLink";
import { projects } from "../projects";
import type { Project } from "../projects";
import ImageGallery from "./ImageGallery";
import KeyboardNavigation from "./KeyboardNavigation";

interface ExternalLinkItem {
	label: string;
	href: string;
	external: boolean;
}

function collectLinks(project: Project): ExternalLinkItem[] {
	const items: ExternalLinkItem[] = [];
	if (project.siteUrl) {
		items.push({
			label: project.siteUrl === "/" ? "このサイト" : "サイトを見る",
			href: project.siteUrl,
			external: project.siteUrl !== "/",
		});
	}
	if (project.githubUrl) {
		items.push({
			label: project.githubUrlText || "GitHub",
			href: project.githubUrl,
			external: true,
		});
	}
	if (project.githubUrl2) {
		items.push({
			label: project.githubUrl2Text || "GitHub",
			href: project.githubUrl2,
			external: true,
		});
	}
	if (project.docsUrl) {
		items.push({
			label: project.docsUrlText || "Docs",
			href: project.docsUrl,
			external: true,
		});
	}
	if (project.installUrl) {
		items.push({
			label: project.installUrlText || "インストール",
			href: project.installUrl,
			external: true,
		});
	}
	if (project.installUrl2) {
		items.push({
			label: project.installUrl2Text || "インストール",
			href: project.installUrl2,
			external: true,
		});
	}
	if (project.movieUrl) {
		items.push({
			label: "映像を見る",
			href: project.movieUrl,
			external: true,
		});
	}
	return items;
}

export default function ProjectContent({ project }: { project: Project }) {
	const visibleProjects = projects.filter((p) => p.id !== 0);
	const currentIndex = visibleProjects.findIndex(
		(p) => p.path === project.path,
	);
	const prevProject =
		currentIndex > 0 ? visibleProjects[currentIndex - 1] : null;
	const nextProject =
		currentIndex >= 0 && currentIndex < visibleProjects.length - 1
			? visibleProjects[currentIndex + 1]
			: null;

	const paragraphs = project.description
		.split(/\n{2,}/)
		.map((p) => p.trim())
		.filter(Boolean);
	const links = collectLinks(project);

	return (
		<SiteShell active="works" wide>
			<KeyboardNavigation />
			<main>
				<article className="space-y-8">
					{/* Header directly mirroring unagi's article ShowPage */}
					<header className="space-y-6 border-b border-base-content/10 pb-8">
						<p className="text-base-content/45 text-sm">
							<TransitionLink
								href="/"
								className="hover:text-base-content hover:underline"
							>
								works
							</TransitionLink>
							<span aria-hidden="true"> / </span>
							<span>{project.title}</span>
						</p>

						<div className="flex items-center justify-between gap-4">
							<h1 className="min-w-0 text-2xl font-semibold tracking-tight leading-snug">
								{project.title}
							</h1>
							<BrailleShareButton
								seed={project.path}
								title={project.title}
							/>
						</div>

						<div className="flex flex-wrap items-center gap-3 text-sm text-base-content/45">
							<time>{project.year}年</time>
							{project.technologies.length > 0 ? (
								<ul className="flex flex-wrap gap-2">
									{project.technologies.map((tech) => (
										<li key={`tech-${tech}`}>
											<span className="unagi-badge">
												{tech}
											</span>
										</li>
									))}
								</ul>
							) : null}
						</div>
					</header>

					<ImageGallery
						images={project.images}
						title={project.title}
						projectId={project.id}
					/>

					<div className="article-prose">
						{paragraphs.map((paragraph, idx) => (
							<p
								key={`${project.path}-p-${idx}`}
								className="whitespace-pre-line"
							>
								{paragraph}
							</p>
						))}
					</div>

					{links.length > 0 ? (
						<section
							className="space-y-3 pt-2"
							aria-labelledby="project-links-title"
						>
							<h2
								id="project-links-title"
								className="text-base font-semibold tracking-tight"
							>
								Links
							</h2>
							<ul className="about-socials">
								{links.map((item) => (
									<li key={`${item.label}-${item.href}`}>
										{item.external ? (
											<a
												href={item.href}
												target="_blank"
												rel="noopener noreferrer"
												className="about-social-link"
											>
												<span>{item.label}</span>
												<span
													className="text-xs text-base-content/45"
													aria-hidden="true"
												>
													↗
												</span>
											</a>
										) : (
											<TransitionLink
												href={item.href}
												className="about-social-link"
											>
												{item.label}
											</TransitionLink>
										)}
									</li>
								))}
							</ul>
						</section>
					) : null}

					{/* Iconic unagi braille end-mark */}
					<div className="article-end">
						<span className="article-end-line" aria-hidden="true" />
						<p className="article-end-label">
							<span
								className="article-end-mark"
								aria-hidden="true"
							>
								⠿
							</span>
							<span>{project.title}</span>
							<span
								className="article-end-mark"
								aria-hidden="true"
							>
								⠿
							</span>
						</p>
						<span className="article-end-line" aria-hidden="true" />
					</div>

					{/* Prev / Next navigation */}
					<nav
						className="flex items-center justify-between gap-4 text-sm"
						aria-label="前後の作品"
					>
						<div>
							{prevProject ? (
								<TransitionLink
									href={`/portfolio/${prevProject.path}`}
									className="text-base-content/55 hover:text-base-content hover:underline transition-colors"
								>
									← {prevProject.title}
								</TransitionLink>
							) : (
								<TransitionLink
									href="/"
									className="text-base-content/55 hover:text-base-content hover:underline transition-colors"
								>
									← Works 一覧へ
								</TransitionLink>
							)}
						</div>
						<div>
							{nextProject ? (
								<TransitionLink
									href={`/portfolio/${nextProject.path}`}
									className="text-base-content/55 hover:text-base-content hover:underline transition-colors"
								>
									{nextProject.title} →
								</TransitionLink>
							) : null}
						</div>
					</nav>
				</article>
			</main>
		</SiteShell>
	);
}
