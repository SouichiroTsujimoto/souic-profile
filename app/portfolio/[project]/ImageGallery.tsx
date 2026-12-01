"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

interface ImageGalleryProps {
	images: string[];
	title: string;
	projectId: number;
}

export default function ImageGallery({
	images,
	title,
	projectId,
}: ImageGalleryProps) {
	const [activeIndex, setActiveIndex] = useState(0);
	const [zoomOpen, setZoomOpen] = useState(false);

	useEffect(() => {
		if (!zoomOpen) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.stopPropagation();
				setZoomOpen(false);
			} else if (e.key === "ArrowRight" && images.length > 1) {
				setActiveIndex((prev) => (prev + 1) % images.length);
			} else if (e.key === "ArrowLeft" && images.length > 1) {
				setActiveIndex(
					(prev) => (prev - 1 + images.length) % images.length,
				);
			}
		};
		window.addEventListener("keydown", onKey, true);
		return () => window.removeEventListener("keydown", onKey, true);
	}, [zoomOpen, images.length]);

	if (images.length === 0) return null;

	const currentSrc = images[activeIndex] ?? images[0];

	return (
		<>
			<div className="space-y-3">
				<button
					type="button"
					onClick={() => setZoomOpen(true)}
					className="group block w-full overflow-hidden rounded-xl border border-base-content/12 bg-base-100 text-left cursor-zoom-in"
					aria-label={`${title}の画像を拡大表示`}
				>
					<Image
						src={currentSrc}
						alt={`${title}のスクリーンショット`}
						width={1200}
						height={750}
						priority
						sizes="(min-width: 768px) 640px, 100vw"
						className="block max-h-[460px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
					/>
				</button>

				{images.length > 1 ? (
					<div className="flex flex-wrap gap-2">
						{images.map((src, idx) => {
							const isSelected = idx === activeIndex;
							return (
								<button
									key={`${projectId}-${src}`}
									type="button"
									onClick={() => setActiveIndex(idx)}
									aria-label={`${title}の画像 ${idx + 1} を表示`}
									aria-pressed={isSelected}
									className={`relative h-14 w-24 overflow-hidden rounded-lg border transition-colors cursor-pointer ${
										isSelected
											? "border-primary"
											: "border-base-content/12 opacity-60 hover:opacity-100"
									}`}
								>
									<Image
										src={src}
										alt=""
										fill
										sizes="96px"
										className="object-cover"
									/>
								</button>
							);
						})}
					</div>
				) : null}
			</div>

			{zoomOpen ? (
				<dialog
					open
					aria-label={`${title}の拡大画像`}
					onClick={() => setZoomOpen(false)}
					onKeyDown={(e) => {
						if (e.key === "Escape") setZoomOpen(false);
					}}
					className="fixed inset-0 z-50 m-0 flex h-full w-full max-h-none max-w-none items-center justify-center border-0 bg-black/85 p-4 sm:p-8 cursor-zoom-out backdrop-blur-xs"
				>
					<div
						className="relative max-h-[88vh] max-w-5xl w-full flex items-center justify-center"
						onClick={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
					>
						<Image
							src={currentSrc}
							alt={title}
							width={1400}
							height={900}
							className="max-h-[85vh] w-auto max-w-full rounded-xl border border-white/15 object-contain"
						/>
						<button
							type="button"
							onClick={() => setZoomOpen(false)}
							aria-label="閉じる"
							className="absolute -top-10 right-0 text-sm text-white/70 hover:text-white cursor-pointer"
						>
							ESC / 閉じる
						</button>
					</div>
				</dialog>
			) : null}
		</>
	);
}
