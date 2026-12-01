"use client";

import { BackToTopButton, SiteBrandMark } from "@/app/components/BrailleIcons";
import { useTheme } from "@/app/components/ThemeProvider";
import { TransitionLink } from "@/app/components/TransitionLink";
import { SITE_PUBLIC_HANDLE } from "@/app/lib/siteProfile";

export type NavTab = "works" | "career" | "me";

interface SiteShellProps {
	active: NavTab;
	wide?: boolean;
	children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; href: string }[] = [
	{ id: "works", label: "Works", href: "/" },
	{ id: "career", label: "Career", href: "/portfolio/career" },
	{ id: "me", label: "Me", href: "/portfolio/profile" },
];

export default function SiteShell({
	active,
	wide = false,
	children,
}: SiteShellProps) {
	const { toggleTheme, resolvedTheme } = useTheme();

	return (
		<div id="top" className="min-h-screen bg-base-100 text-base-content">
			<header className="site-header">
				<div className="site-header-inner">
					<TransitionLink
						href="/"
						className="site-brand group/brand"
						aria-label={`${SITE_PUBLIC_HANDLE} トップへ`}
					>
						<SiteBrandMark />
						<span className="text-base sm:text-lg font-extrabold tracking-tight">
							{SITE_PUBLIC_HANDLE}
						</span>
					</TransitionLink>

					<nav className="site-header-nav" aria-label="メイン">
						<ul className="flex items-center gap-3.5 sm:gap-5">
							{NAV_ITEMS.map((item) => {
								const isActive = active === item.id;
								return (
									<li key={item.id}>
										<TransitionLink
											href={item.href}
											aria-current={
												isActive ? "page" : undefined
											}
											className={`text-sm sm:text-[15px] transition-colors ${
												isActive
													? "text-base-content font-medium"
													: "text-base-content/45 hover:text-base-content"
											}`}
										>
											{item.label}
										</TransitionLink>
									</li>
								);
							})}
						</ul>
					</nav>

					<button
						type="button"
						onClick={toggleTheme}
						className="site-header-theme"
						aria-label={
							resolvedTheme === "dark"
								? "ライトテーマに切り替え"
								: "ダークテーマに切り替え"
						}
					>
						<svg
							className="site-header-theme-icon site-header-theme-sun"
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							aria-hidden="true"
						>
							<path d="M5.64,17l-.71.71a1,1,0,0,0,0,1.41,1,1,0,0,0,1.41,0l.71-.71A1,1,0,0,0,5.64,17ZM5,12a1,1,0,0,0-1-1H3a1,1,0,0,0,0,2H4A1,1,0,0,0,5,12Zm7-7a1,1,0,0,0,1-1V3a1,1,0,0,0-2,0V4A1,1,0,0,0,12,5ZM5.64,7.05a1,1,0,0,0,.7.29,1,1,0,0,0,.71-.29,1,1,0,0,0,0-1.41l-.71-.71A1,1,0,0,0,4.93,6.34Zm12,.29a1,1,0,0,0,.7-.29l.71-.71a1,1,0,1,0-1.41-1.41L17,5.64a1,1,0,0,0,0,1.41A1,1,0,0,0,17.66,7.34ZM21,11H20a1,1,0,0,0,0,2h1a1,1,0,0,0,0-2Zm-9,8a1,1,0,0,0-1,1v1a1,1,0,0,0,2,0V20A1,1,0,0,0,12,19ZM18.36,17A1,1,0,0,0,17,18.36l.71.71a1,1,0,0,0,1.41,0,1,1,0,0,0,0-1.41ZM12,6.5A5.5,5.5,0,1,0,17.5,12,5.51,5.51,0,0,0,12,6.5Zm0,9A3.5,3.5,0,1,1,15.5,12,3.5,3.5,0,0,1,12,15.5Z" />
						</svg>
						<svg
							className="site-header-theme-icon site-header-theme-moon"
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							aria-hidden="true"
						>
							<path d="M21.64,13a1,1,0,0,0-1.05-.14,8.05,8.05,0,0,1-3.37.73A8.15,8.15,0,0,1,9.08,5.49a8.59,8.59,0,0,1,.25-2A1,1,0,0,0,8,2.36,10.14,10.14,0,1,0,22,14.05,1,1,0,0,0,21.64,13Zm-9.5,6.69A8.14,8.14,0,0,1,7.08,5.22v.27A10.15,10.15,0,0,0,17.22,15.63a9.79,9.79,0,0,0,2.1-.22A8.11,8.11,0,0,1,12.14,19.73Z" />
						</svg>
					</button>
				</div>
			</header>

			<div
				className={`mx-auto w-full px-6 pb-24 pt-8 sm:pt-10 ${
					wide ? "max-w-2xl" : "max-w-lg"
				}`}
			>
				{children}
			</div>

			<BackToTopButton />
		</div>
	);
}
