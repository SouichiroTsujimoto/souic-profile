"use client";

import SiteShell from "@/app/components/SiteShell";
import { TransitionLink } from "@/app/components/TransitionLink";
import { SITE_PUBLIC_HANDLE } from "@/app/lib/siteProfile";
import { careerEvents } from "../careerEvents";

export default function CareerContent() {
	return (
		<SiteShell active="career">
			<main className="flex flex-col gap-10">
				<header className="space-y-3">
					<p
						className="about-rise text-base-content/45 text-sm"
						style={{ "--i": 0 } as React.CSSProperties}
					>
						<TransitionLink
							href="/"
							className="hover:text-base-content hover:underline"
						>
							{SITE_PUBLIC_HANDLE}
						</TransitionLink>
						<span aria-hidden="true"> / </span>
						<span>career</span>
					</p>
					<h1
						className="about-rise text-xl font-semibold tracking-tight"
						style={{ "--i": 1 } as React.CSSProperties}
					>
						Career
					</h1>
					<p
						className="about-rise text-base-content/55 text-[15px] leading-relaxed"
						style={{ "--i": 2 } as React.CSSProperties}
					>
						これまでのインターンシップ・活動・資格のタイムラインです。
					</p>
				</header>

				<ol className="relative border-l border-base-content/12 pl-6 space-y-10">
					{careerEvents.map((event, index) => (
						<li
							key={`${event.date}-${event.title}`}
							className="career-entry about-rise relative space-y-1.5"
							style={{ "--i": index + 3 } as React.CSSProperties}
						>
							<span
								className="career-dot absolute -left-[1.72rem] top-[0.42rem] h-2 w-2 rounded-full bg-base-content/40"
								aria-hidden="true"
							/>
							<time className="block font-mono text-sm tabular-nums text-base-content/45">
								{event.date}
							</time>
							{event.link ? (
								<h2 className="text-[15px] font-medium leading-snug tracking-tight">
									<a
										href={event.link}
										target="_blank"
										rel="noopener noreferrer"
										className="unagi-link"
									>
										<span aria-hidden="true">
											{event.icon}
										</span>{" "}
										{event.title}
									</a>
								</h2>
							) : (
								<h2 className="text-[15px] font-medium leading-snug tracking-tight">
									<span aria-hidden="true">{event.icon}</span>{" "}
									{event.title}
								</h2>
							)}
							{event.description ? (
								<p className="text-base-content/55 text-[15px] leading-relaxed">
									{event.description}
								</p>
							) : null}
						</li>
					))}
				</ol>
			</main>
		</SiteShell>
	);
}
