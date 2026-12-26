"use client";

import {
	OPEN_PORTFOLIO_QUERY_KEY,
	OPEN_PORTFOLIO_QUERY_VALUE,
	PORTFOLIO_SECTION_ID,
} from "@/app/lib/homePortfolioNav";
import { userScrollBehavior } from "@/app/lib/scrollBehaviorPreference";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** `/portfolio` から `?openPortfolio=1` 付きで来たとき、作品一覧まで動かしてからクエリを消す */
export default function OpenPortfolioScroll() {
	const router = useRouter();
	const asked =
		useSearchParams().get(OPEN_PORTFOLIO_QUERY_KEY) ===
		OPEN_PORTFOLIO_QUERY_VALUE;

	useEffect(() => {
		if (!asked) return;
		requestAnimationFrame(() => {
			document.getElementById(PORTFOLIO_SECTION_ID)?.scrollIntoView({
				behavior: userScrollBehavior(),
				block: "start",
			});
		});
		const timer = window.setTimeout(() => {
			router.replace("/", { scroll: false });
		}, 350);
		return () => window.clearTimeout(timer);
	}, [asked, router]);

	return null;
}
