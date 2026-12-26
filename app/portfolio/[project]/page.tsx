import HomePage from "@/app/home/HomePage";
import { shareMetadata } from "@/app/lib/shareMetadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { projects } from "../projects";

type Props = { params: Promise<{ project: string }> };

/** id 0 は一覧に出さない空の項目 */
const works = projects.filter((project) => project.id !== 0);
const findWork = async ({ params }: Props) => {
	const { project } = await params;
	return works.find((work) => work.path === project);
};

/** 登録していない作品は404にする */
export const dynamicParams = false;

export function generateStaticParams() {
	return works.map((work) => ({ project: work.path }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
	const work = await findWork(props);
	if (work === undefined) return { title: "作品が見つかりません" };
	return shareMetadata({
		path: `/portfolio/${work.path}`,
		title: work.title,
		description: work.description.slice(0, 160),
		image: work.images[0],
	});
}

export default async function WorkPage(props: Props) {
	const work = await findWork(props);
	if (work === undefined) notFound();
	return <HomePage opened={`/portfolio/${work.path}`} />;
}
