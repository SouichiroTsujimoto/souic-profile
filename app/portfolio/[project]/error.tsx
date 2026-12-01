"use client";

import SiteShell from "@/app/components/SiteShell";
import { TransitionLink } from "@/app/components/TransitionLink";
import { useEffect } from "react";

export default function ShowError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	useEffect(() => {
		console.error("Project error:", error);
	}, [error]);

	return (
		<SiteShell active="works">
			<main className="space-y-6">
				<h1 className="text-xl font-semibold tracking-tight">エラー</h1>
				<p className="text-base-content/55 text-[15px] leading-relaxed">
					{error.message ||
						"プロジェクトの読み込み中にエラーが発生しました。"}
				</p>
				<div className="flex flex-wrap items-center gap-5">
					<TransitionLink href="/" className="about-social-link">
						Works 一覧へ戻る
					</TransitionLink>
					<button
						type="button"
						onClick={reset}
						className="about-social-link"
					>
						再試行
					</button>
				</div>
			</main>
		</SiteShell>
	);
}
