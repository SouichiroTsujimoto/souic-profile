import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "../projects";
import ProjectContent from "./ProjectContent";

export async function generateStaticParams() {
	return projects
		.filter((project) => project.id !== 0 && project.path !== "")
		.map((project) => ({
			project: project.path,
		}));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ project: string }>;
}): Promise<Metadata> {
	const projectPath = (await params).project;
	const project = projects.find((p) => p.id !== 0 && p.path === projectPath);

	if (!project) {
		return {
			title: "プロジェクトが見つかりません",
		};
	}

	return {
		title: `${project.title} · wuhu1sland`,
		description: project.description.slice(0, 160),
	};
}

export default async function ProjectPage({
	params,
}: {
	params: Promise<{ project: string }>;
}) {
	const projectPath = (await params).project;
	const project = projects.find((p) => p.id !== 0 && p.path === projectPath);

	if (!project) {
		notFound();
	}

	return <ProjectContent project={project} />;
}
