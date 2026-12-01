"use client";

import SiteShell from "@/app/components/SiteShell";
import { useCopyWithFeedback } from "@/app/hooks/useCopyWithFeedback";
import {
	PROFILE_AFFILIATION_DSFA,
	PROFILE_AFFILIATION_KMC,
	PROFILE_BIRTH_DATE_ISO,
	PROFILE_MAIN_SKILL_TAGS,
	SITE_CONTACT_EMAIL,
	SITE_DISPLAY_NAME_EN,
	SITE_DISPLAY_NAME_JA,
	SITE_PROFILE_AVATAR_SRC,
	SITE_PUBLIC_HANDLE,
	SITE_SIGNAL_USERNAME,
	calculateAge,
	profileUniversityOneLine,
} from "@/app/lib/siteProfile";
import Image from "next/image";

const PROFILE_COPY_ROWS = [
	{
		key: "mail",
		prefix: "mail",
		ariaNoun: "メールアドレス",
		value: SITE_CONTACT_EMAIL,
	},
	{
		key: "signal",
		prefix: "Signal",
		ariaNoun: "Signal ユーザー名",
		value: SITE_SIGNAL_USERNAME,
	},
] as const;

export default function ProfileContent() {
	const age = calculateAge();
	const { copy, copiedKey, liveMessage } = useCopyWithFeedback();
	const birthSlash = PROFILE_BIRTH_DATE_ISO.replace(/-0?/g, "/");

	return (
		<SiteShell active="me">
			<main className="flex flex-col gap-10">
				{/* Header directly mirroring unagi's /about (Me) page */}
				<header className="space-y-5">
					<Image
						src={SITE_PROFILE_AVATAR_SRC}
						alt={SITE_PUBLIC_HANDLE}
						width={320}
						height={320}
						priority
						className="about-rise h-40 w-40 rounded-2xl object-cover"
						style={{ "--i": 0 } as React.CSSProperties}
					/>
					<div className="space-y-4">
						<h1
							className="about-rise text-xl font-semibold tracking-tight"
							style={{ "--i": 1 } as React.CSSProperties}
						>
							{SITE_DISPLAY_NAME_EN} (@{SITE_PUBLIC_HANDLE})
						</h1>
						<p
							className="about-rise text-base-content/55 text-[15px] leading-relaxed"
							style={{ "--i": 2 } as React.CSSProperties}
						>
							{SITE_DISPLAY_NAME_JA}・
							<time dateTime={PROFILE_BIRTH_DATE_ISO}>
								{birthSlash}
							</time>
							・{age}歳・学部3回生
						</p>
						<ul className="about-socials" aria-label="Links">
							<li
								className="about-rise"
								style={{ "--i": 3 } as React.CSSProperties}
							>
								<a
									href="https://x.com/wuhu1sland"
									className="about-social-link"
									rel="me noopener noreferrer"
									target="_blank"
								>
									X
								</a>
							</li>
							<li
								className="about-rise"
								style={{ "--i": 4 } as React.CSSProperties}
							>
								<a
									href="https://github.com/SouichiroTsujimoto"
									className="about-social-link"
									rel="me noopener noreferrer"
									target="_blank"
								>
									GitHub
								</a>
							</li>
							<li
								className="about-rise"
								style={{ "--i": 5 } as React.CSSProperties}
							>
								<a
									href="https://unagi.wuhu1s.land/"
									className="about-social-link"
									rel="me noopener noreferrer"
									target="_blank"
								>
									unagi
								</a>
							</li>
						</ul>
					</div>
				</header>

				<section
					className="space-y-3"
					aria-labelledby="affiliation-title"
				>
					<h2
						id="affiliation-title"
						className="about-rise text-base font-semibold tracking-tight"
						style={{ "--i": 6 } as React.CSSProperties}
					>
						所属
					</h2>
					<ul
						className="about-rise space-y-1.5 text-base-content/55 text-[15px] leading-relaxed"
						style={{ "--i": 7 } as React.CSSProperties}
					>
						<li>{profileUniversityOneLine()}</li>
						<li>{PROFILE_AFFILIATION_DSFA}</li>
						<li>{PROFILE_AFFILIATION_KMC}</li>
					</ul>
				</section>

				<section className="space-y-3" aria-labelledby="skills-title">
					<h2
						id="skills-title"
						className="about-rise text-base font-semibold tracking-tight"
						style={{ "--i": 8 } as React.CSSProperties}
					>
						スキル
					</h2>
					<ul
						className="about-rise flex flex-wrap gap-2"
						style={{ "--i": 9 } as React.CSSProperties}
					>
						{PROFILE_MAIN_SKILL_TAGS.map((tag) => (
							<li key={tag}>
								<span className="unagi-badge">{tag}</span>
							</li>
						))}
					</ul>
				</section>

				<section className="space-y-4" aria-labelledby="contact-title">
					<h2
						id="contact-title"
						className="about-rise text-base font-semibold tracking-tight"
						style={{ "--i": 10 } as React.CSSProperties}
					>
						連絡先
					</h2>
					<div
						className="about-rise flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6"
						style={{ "--i": 11 } as React.CSSProperties}
					>
						<ul className="space-y-2 text-[15px] leading-relaxed text-base-content/55">
							{PROFILE_COPY_ROWS.map((row) => (
								<li
									key={row.key}
									className="flex flex-wrap items-center gap-2"
								>
									<span className="text-base-content/45 min-w-12">
										{row.prefix}
									</span>
									<button
										type="button"
										className="about-social-link font-mono text-sm text-base-content"
										onClick={() =>
											copy(
												row.key,
												row.value,
												`${row.ariaNoun}をコピーしました`,
											)
										}
										aria-label={`${row.ariaNoun} ${row.value} をコピー`}
									>
										{row.value}
									</button>
									{copiedKey === row.key ? (
										<span
											className="text-xs text-primary"
											aria-hidden="true"
										>
											コピーしました
										</span>
									) : null}
								</li>
							))}
						</ul>
						<span className="sr-only" aria-live="polite">
							{liveMessage}
						</span>
						<div className="shrink-0">
							<Image
								src="/qr-wuhu1sland2.webp"
								alt="wuhu1s.land QR code"
								width={120}
								height={120}
								className="h-28 w-28 rounded-xl border border-base-content/12 object-cover"
							/>
						</div>
					</div>
				</section>
			</main>
		</SiteShell>
	);
}
