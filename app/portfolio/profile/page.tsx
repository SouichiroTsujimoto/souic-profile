import HomePage from "@/app/home/HomePage";
import { shareMetadata } from "@/app/lib/shareMetadata";
import { PROFILE_PAGE_METADATA_DESCRIPTION } from "@/app/lib/siteProfile";

export const metadata = shareMetadata({
	path: "/portfolio/profile",
	title: "プロフィール",
	description: PROFILE_PAGE_METADATA_DESCRIPTION,
});

export default function ProfilePage() {
	return <HomePage opened="/portfolio/profile" />;
}
