"use client";

import { TransitionLink } from "@/app/components/TransitionLink";
import type { Project } from "@/app/portfolio/projects";
import Image from "next/image";
import NextLink from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import HomePreview from "./HomePreview";
import styles from "./home.module.css";

type Offset = { x: number; y: number };
const CENTERED: Offset = { x: 0, y: 0 };

/** 別タブで開くなどの操作は、ふつうのリンクとして扱う */
const opensElsewhere = (event: React.MouseEvent) =>
	event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

function externalLinks(work: Project): { href: string; label: string }[] {
	return [
		{ href: work.siteUrl, label: "サイトを見る" },
		{ href: work.githubUrl, label: work.githubUrlText ?? "GitHub" },
		{ href: work.githubUrl2, label: work.githubUrl2Text ?? "GitHub" },
		{ href: work.docsUrl, label: work.docsUrlText ?? "ドキュメント" },
		{ href: work.movieUrl, label: "映像を見る" },
		{ href: work.installUrl, label: work.installUrlText ?? "インストール" },
		{
			href: work.installUrl2,
			label: work.installUrl2Text ?? "インストール",
		},
	].flatMap(({ href, label }) => (href ? [{ href, label }] : []));
}

function WorkWindow({ work, onClose }: { work: Project; onClose: () => void }) {
	const windowRef = useRef<HTMLDialogElement>(null);
	const bodyRef = useRef<HTMLDivElement>(null);
	const [offset, setOffset] = useState(CENTERED);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") onClose();
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [onClose]);

	// 開いたまま別の作品に替えたときも、先頭から読めるようにする
	// biome-ignore lint/correctness/useExhaustiveDependencies: 作品が替わるたびに行う
	useEffect(() => {
		bodyRef.current?.scrollTo(0, 0);
		windowRef.current?.focus({ preventScroll: true });
	}, [work.id]);

	/** タイトルバーをつかんで動かす。バーが画面の外へ出ない範囲まで */
	const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
		const frame = windowRef.current;
		if (event.button !== 0 || frame === null) return;
		if ((event.target as Element).closest("button")) return;
		const bar = event.currentTarget;
		const { pointerId, clientX, clientY } = event;
		const box = frame.getBoundingClientRect();
		const within = (value: number, min: number, max: number) =>
			Math.max(min, Math.min(max, value));
		const move = (to: PointerEvent) => {
			if (to.pointerId !== pointerId) return;
			const left = within(
				box.left + to.clientX - clientX,
				80 - box.width,
				window.innerWidth - 80,
			);
			const top = within(
				box.top + to.clientY - clientY,
				0,
				window.innerHeight - bar.offsetHeight,
			);
			setOffset({
				x: offset.x + left - box.left,
				y: offset.y + top - box.top,
			});
		};
		const ends = new AbortController();
		const end = () => ends.abort();
		bar.setPointerCapture(pointerId);
		bar.addEventListener("pointermove", move, { signal: ends.signal });
		bar.addEventListener("lostpointercapture", end, {
			signal: ends.signal,
		});
	};

	return (
		<dialog
			ref={windowRef}
			open
			className={styles.window}
			aria-labelledby="work-window-title"
			tabIndex={-1}
			style={{ translate: `${offset.x}px ${offset.y}px` }}
		>
			<div className={styles.windowBar} onPointerDown={startDrag}>
				<h3 id="work-window-title">{work.title}</h3>
				<button type="button" onClick={onClose} aria-label="閉じる">
					×
				</button>
			</div>
			<div ref={bodyRef} className={styles.windowBody}>
				{work.images.length > 0 ? (
					<Image
						key={work.images[0]}
						src={work.images[0]}
						alt={`${work.title}の画面`}
						width={1040}
						height={650}
						sizes="(max-width: 600px) 92vw, 520px"
						className={styles.windowImage}
					/>
				) : null}
				<p className={styles.windowText}>{work.description}</p>
				<p className={styles.windowMeta}>
					{work.year}年 / {work.technologies.join(", ")}
				</p>
				<ul className={styles.windowLinks}>
					{externalLinks(work).map(({ href, label }) => (
						<li key={href}>
							<a href={href} target="_blank" rel="noreferrer">
								{label}
							</a>
						</li>
					))}
					<li>
						<TransitionLink href={`/portfolio/${work.path}`}>
							作品ページを開く
						</TransitionLink>
					</li>
				</ul>
			</div>
		</dialog>
	);
}

export default function WorkList({ works }: { works: Project[] }) {
	const [opened, setOpened] = useState<Project | null>(null);
	const openerRef = useRef<HTMLAnchorElement | null>(null);

	const close = useCallback(() => {
		setOpened(null);
		openerRef.current?.focus({ preventScroll: true });
	}, []);

	return (
		<>
			<ul className={styles.list}>
				{works.map((work) => (
					<li key={work.id}>
						<NextLink
							href={`/portfolio/${work.path}`}
							aria-haspopup="dialog"
							onClick={(event) => {
								if (opensElsewhere(event)) return;
								event.preventDefault();
								openerRef.current = event.currentTarget;
								setOpened(work);
							}}
						>
							{work.title}
						</NextLink>
						<span className={styles.date}>{work.year}</span>
						<HomePreview src={work.images[0]} />
					</li>
				))}
			</ul>
			{opened === null ? null : (
				<WorkWindow work={opened} onClose={close} />
			)}
		</>
	);
}
