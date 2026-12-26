import HomePage from "@/app/home/HomePage";
import { shareMetadata } from "@/app/lib/shareMetadata";
import { CAREER_PAGE_METADATA_DESCRIPTION } from "@/app/lib/siteProfile";

export const metadata = shareMetadata({
	path: "/portfolio/career",
	title: "経歴",
	description: CAREER_PAGE_METADATA_DESCRIPTION,
});

export default function CareerPage() {
	return <HomePage opened="/portfolio/career" />;
}
