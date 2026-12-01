import SiteShell from "@/app/components/SiteShell";

export default function Loading() {
	return (
		<SiteShell active="works" wide>
			<main className="space-y-8 animate-pulse">
				<div className="space-y-4 border-b border-base-content/10 pb-8">
					<div className="h-4 w-32 rounded bg-base-200" />
					<div className="h-7 w-2/3 rounded bg-base-200" />
					<div className="flex gap-2">
						<div className="h-5 w-14 rounded bg-base-200" />
						<div className="h-5 w-16 rounded bg-base-200" />
						<div className="h-5 w-16 rounded bg-base-200" />
					</div>
				</div>
				<div className="aspect-[16/10] w-full rounded-xl bg-base-200" />
				<div className="space-y-3">
					<div className="h-4 w-full rounded bg-base-200" />
					<div className="h-4 w-5/6 rounded bg-base-200" />
					<div className="h-4 w-4/5 rounded bg-base-200" />
				</div>
			</main>
		</SiteShell>
	);
}
