"use client";

import Image from "next/image";
import NextLink from "next/link";
import {
	type ReactNode,
	createContext,
	useCallback,
	useContext,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { AvatarSeat } from "./HomeAvatar";
import styles from "./home.module.css";
import {
	type MorphFrom,
	morphBack,
	morphInto,
	visiblePreview,
} from "./morphImage";

type Offset = { x: number; y: number };

type OpenWindow = {
	/** 同じリンクからは一枚だけ開く */
	id: string;
	title: string;
	body: ReactNode;
	/** 閉じたときにフォーカスを返す先 */
	opener: HTMLElement;
	/** 開く直前に見えていた画像。小窓の画像はここから動いてくる */
	from?: MorphFrom;
	/** image は画像だけの大きな小窓、avatar はアバターが右下に来る小窓 */
	kind?: "image" | "avatar";
	/** 何枚ぶんずらして開くか */
	step: number;
	/** 大きいほど手前 */
	order: number;
};

type OpenRequest = Omit<OpenWindow, "step" | "order">;

/** ずらす枚数の上限。これを超えたら最初の位置に戻る */
const MAX_STEPS = 6;

const WindowsContext = createContext<{
	open: (request: OpenRequest) => void;
	close: (id: string) => void;
	openIds: ReadonlySet<string>;
}>({ open: () => {}, close: () => {}, openIds: new Set() });

export const useWindows = () => useContext(WindowsContext);

const topmost = (windows: OpenWindow[]): OpenWindow | undefined =>
	windows.reduce<OpenWindow | undefined>(
		(top, each) => (top && top.order > each.order ? top : each),
		undefined,
	);

const raised = (windows: OpenWindow[], id: string): OpenWindow[] => {
	const top = topmost(windows);
	if (top === undefined || top.id === id) return windows;
	return windows.map((each) =>
		each.id === id ? { ...each, order: top.order + 1 } : each,
	);
};

/** 前の小窓に重なりきらないよう、空いているいちばん浅い段を使う */
const freeStep = (windows: OpenWindow[]): number => {
	for (let step = 0; step < MAX_STEPS; step++) {
		if (!windows.some((each) => each.step === step)) return step;
	}
	return windows.length % MAX_STEPS;
};

function HomeWindow({
	opened,
	isTop,
	onRaise,
	onClose,
}: {
	opened: OpenWindow;
	isTop: boolean;
	onRaise: (id: string) => void;
	onClose: (id: string) => void;
}) {
	const titleId = useId();
	const frameRef = useRef<HTMLDialogElement>(null);
	const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
	const { id, title, body, step, order, from, kind } = opened;

	// 描く前に始めて、プレビューが消えた瞬間を見せない
	// biome-ignore lint/correctness/useExhaustiveDependencies: 開いたときに一度だけ
	useLayoutEffect(() => {
		if (from === undefined || frameRef.current === null) return;
		return morphInto(frameRef.current, from, styles.flying);
	}, []);

	// 開いたときと、一覧から選び直して手前に来たとき
	useEffect(() => {
		const frame = frameRef.current;
		if (!isTop || frame === null) return;
		if (!frame.contains(document.activeElement)) {
			frame.focus({ preventScroll: true });
		}
	}, [isTop]);

	/** タイトルバーをつかんで動かす。バーが画面の外へ出ない範囲まで */
	const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
		const frame = frameRef.current;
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
		const { signal } = ends;
		bar.setPointerCapture(pointerId);
		bar.addEventListener("pointermove", move, { signal });
		bar.addEventListener("lostpointercapture", () => ends.abort(), {
			signal,
		});
	};

	return (
		<dialog
			ref={frameRef}
			open
			className={styles.window}
			data-kind={kind}
			data-window={id}
			aria-labelledby={titleId}
			tabIndex={-1}
			onPointerDownCapture={() => onRaise(id)}
			onFocusCapture={() => onRaise(id)}
			style={
				{
					"--step": step,
					zIndex: 200 + order,
					translate: `${offset.x}px ${offset.y}px`,
				} as React.CSSProperties
			}
		>
			<div className={styles.windowFrame}>
				<div className={styles.windowBar} onPointerDown={startDrag}>
					<h2 id={titleId}>{title}</h2>
					<button
						type="button"
						onClick={() => onClose(id)}
						aria-label="閉じる"
						data-hug="inside"
					>
						×
					</button>
				</div>
				<div className={styles.windowBody}>{body}</div>
			</div>
			{kind === "avatar" ? (
				<AvatarSeat onPress={() => onRaise(id)} />
			) : null}
		</dialog>
	);
}

/** 小窓をいくつでも同時に開けるようにする。中の WindowLink から開く */
export default function HomeWindows({ children }: { children: ReactNode }) {
	const [windows, setWindows] = useState<OpenWindow[]>([]);
	const windowsRef = useRef(windows);
	windowsRef.current = windows;

	const open = useCallback(
		(next: OpenRequest) =>
			setWindows((all) => {
				if (all.some((each) => each.id === next.id)) {
					return raised(all, next.id);
				}
				const order = (topmost(all)?.order ?? 0) + 1;
				return [...all, { ...next, step: freeStep(all), order }];
			}),
		[],
	);

	const raise = useCallback(
		(id: string) => setWindows((all) => raised(all, id)),
		[],
	);

	const close = useCallback((id: string) => {
		const closing = windowsRef.current.find((each) => each.id === id);
		const rest = windowsRef.current.filter((each) => each.id !== id);
		if (closing?.kind === "image") {
			const frame = document.querySelector(
				`[data-window="${CSS.escape(id)}"]`,
			);
			if (frame) morphBack(frame, closing.opener, styles.flying);
		}
		setWindows(rest);
		// ほかに開いていれば、次に手前の小窓が自分でフォーカスを受け取る
		if (rest.length === 0) closing?.opener.focus({ preventScroll: true });
	}, []);

	const anyOpen = windows.length > 0;
	useEffect(() => {
		if (!anyOpen) return;
		const onKeyDown = (event: KeyboardEvent) => {
			const top = topmost(windowsRef.current);
			if (event.key === "Escape" && top) close(top.id);
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [anyOpen, close]);

	const topId = topmost(windows)?.id;
	const value = useMemo(
		() => ({
			open,
			close,
			openIds: new Set(windows.map((each) => each.id)),
		}),
		[open, close, windows],
	);

	return (
		<WindowsContext.Provider value={value}>
			{children}
			{topId === undefined ? null : (
				<button
					type="button"
					className={styles.backdrop}
					aria-label="小窓を閉じる"
					tabIndex={-1}
					onClick={() => close(topId)}
				/>
			)}
			{windows.map((each) => (
				<HomeWindow
					key={each.id}
					opened={each}
					isTop={each.id === topId}
					onRaise={raise}
					onClose={close}
				/>
			))}
		</WindowsContext.Provider>
	);
}

/** 押すと小窓が開くリンク。別タブで開くなどの操作は、ふつうのリンクとして働く */
export function WindowLink({
	href,
	title,
	body,
	icon,
	kind,
}: {
	href: string;
	title: string;
	body: ReactNode;
	/** 名前の左に出すアイコン */
	icon?: string;
	kind?: OpenWindow["kind"];
}) {
	const { open, openIds } = useWindows();

	return (
		<NextLink
			href={href}
			aria-haspopup="dialog"
			data-open={openIds.has(href) ? "" : undefined}
			onClick={(event) => {
				if (
					event.metaKey ||
					event.ctrlKey ||
					event.shiftKey ||
					event.altKey
				) {
					return;
				}
				event.preventDefault();
				open({
					id: href,
					title,
					body,
					kind,
					opener: event.currentTarget,
					from: visiblePreview(event.currentTarget),
				});
			}}
		>
			{icon ? (
				<Image
					src={icon}
					alt=""
					width={16}
					height={16}
					className={styles.icon}
				/>
			) : null}
			<span>{title}</span>
		</NextLink>
	);
}
