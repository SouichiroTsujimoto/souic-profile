import {
	SITE_PROFILE_AVATAR_SRC,
	SITE_PUBLIC_HANDLE,
} from "@/app/lib/siteProfile";
import type { Metadata } from "next";

/** 小窓を開いているあいだのタブの題名と、そのURLを共有したときの題名 */
export const windowTitle = (title: string): string =>
	`${title} | ${SITE_PUBLIC_HANDLE}`;

/** 小窓のURLを共有したときの、題名・説明・画像 */
export function shareMetadata({
	path,
	title,
	description,
	image,
}: {
	path: string;
	title: string;
	description: string;
	/** 作品の画面など、大きく見せる画像。なければプロフィール画像を小さく出す */
	image?: string;
}): Metadata {
	const full = windowTitle(title);
	const images = [image ?? SITE_PROFILE_AVATAR_SRC];
	return {
		title: full,
		description,
		alternates: { canonical: path },
		openGraph: {
			title: full,
			description,
			url: path,
			siteName: SITE_PUBLIC_HANDLE,
			locale: "ja_JP",
			type: "website",
			images,
		},
		twitter: {
			card: image ? "summary_large_image" : "summary",
			title: full,
			description,
			images,
		},
	};
}
