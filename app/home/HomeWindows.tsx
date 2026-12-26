"use client";

import { windowTitle } from "@/app/lib/shareMetadata";
import { SITE_PUBLIC_HANDLE } from "@/app/lib/siteProfile";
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
import { isNarrow } from "./isNarrow";
import {
	type MorphFrom,
	morphBack,
	morphInto,
	visiblePreview,
} from "./morphImage";
import { onTraverse, readEntry, sameIds, writeEntry } from "./windowHistory";

type Offset = { x: number; y: number };

type OpenWindow = {
	/** 同じリンクからは一枚だけ開く */
	id: string;
	title: string;
	/** 名前の左に出すアイコン */
	icon?: string;
	body: ReactNode;
	/** 閉じたときにフォーカスを返す先。URLから直接開いたときはない */
	opener?: HTMLElement;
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
	/** 「戻る」「進む」で開き直せるよう、リンクの中身を届ける。返り値で取り消す */
	register: (request: OpenRequest) => () => void;
}>({
	open: () => {},
	close: () => {},
	openIds: new Set(),
	register: () => () => {},
});

export const useWindows = () => useContext(WindowsContext);

const topmost = (windows: OpenWindow[]): OpenWindow | undefined =>
	windows.reduce<OpenWindow | undefined>(
		(top, each) => (top && top.order > each.order ? top : each),
		undefined,
	);

/** 奥から手前への順の id */
const stackedIds = (windows: OpenWindow[]): string[] =>
	[...windows].sort((a, b) => a.order - b.order).map((each) => each.id);

const added = (windows: OpenWindow[], next: OpenRequest): OpenWindow[] => [
	...windows,
	{
		...next,
		step: freeStep(windows),
		order: (topmost(windows)?.order ?? 0) + 1,
	},
];

/** 画像だけの小窓なら、消える前に元の画像へ戻す動きを始める */
function leaveImage(closing: OpenWindow | undefined): void {
	if (closing?.kind !== "image" || !closing.opener) return;
	const frame = document.querySelector(
		`[data-window="${CSS.escape(closing.id)}"]`,
	);
	if (frame) morphBack(frame, closing.opener, styles.flying);
}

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

/** 一覧と小窓の題名で、名前の左に出すアイコン */
function TitleIcon({ src }: { src?: string }) {
	if (src === undefined) return null;
	return (
		<Image
			src={src}
			alt=""
			width={16}
			height={16}
			className={styles.icon}
		/>
	);
}

/** 下にまだ続きがあるか。画像が読み込まれて長さが変わったときも測り直す */
function useMoreBelow() {
	const ref = useRef<HTMLDivElement>(null);
	const [more, setMore] = useState(false);
	const measure = useCallback(() => {
		const box = ref.current;
		if (box === null) return;
		setMore(box.scrollHeight - box.clientHeight - box.scrollTop > 1);
	}, []);

	useLayoutEffect(() => {
		const box = ref.current;
		if (box === null) return;
		measure();
		const observer = new ResizeObserver(measure);
		for (const each of [box, ...box.children]) observer.observe(each);
		return () => observer.disconnect();
	}, [measure]);

	return { ref, more, measure };
}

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
	const { ref: bodyRef, more, measure } = useMoreBelow();
	const { id, title, icon, body, step, order, from, kind } = opened;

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
		if (event.button !== 0 || frame === null || isNarrow()) return;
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
			<span
				className={styles.flatEnd}
				data-shown={more ? undefined : ""}
				aria-hidden="true"
			/>
			<div className={styles.windowFrame}>
				<div className={styles.windowBar} onPointerDown={startDrag}>
					<h2 id={titleId}>
						<TitleIcon src={icon} />
						<span>{title}</span>
					</h2>
					<button
						type="button"
						onClick={() => onClose(id)}
						aria-label="閉じる"
						data-hug="inside"
					>
						×
					</button>
				</div>
				<div
					ref={bodyRef}
					className={styles.windowBody}
					onScroll={measure}
				>
					{body}
				</div>
			</div>
			<span
				className={styles.waveEnd}
				data-shown={more ? "" : undefined}
				aria-hidden="true"
			/>
			{kind === "avatar" ? (
				<AvatarSeat onPress={() => onRaise(id)} />
			) : null}
		</dialog>
	);
}

type Initial = Pick<
	WindowLinkProps,
	"href" | "title" | "icon" | "body" | "kind"
>;

/**
 * 小窓をいくつでも同時に開けるようにする。中の WindowLink から開く。
 * URL はいつも、いちばん手前の小窓のパスになる
 */
export default function HomeWindows({
	initial,
	children,
}: {
	/** 最初から開いておく小窓。そのパスで直接来たとき */
	initial?: Initial;
	children: ReactNode;
}) {
	const [windows, setWindows] = useState<OpenWindow[]>(() =>
		initial ? added([], { ...initial, id: initial.href }) : [],
	);
	const windowsRef = useRef(windows);
	const linksRef = useRef(new Map<string, OpenRequest>());
	/** 閉じるために自分で「戻る」を呼び、その知らせを待っているあいだ true */
	const returningRef = useRef(false);

	const show = useCallback((next: OpenWindow[]) => {
		windowsRef.current = next;
		setWindows(next);
	}, []);

	const register = useCallback((request: OpenRequest) => {
		linksRef.current.set(request.id, request);
		return () => {
			linksRef.current.delete(request.id);
		};
	}, []);

	const open = useCallback(
		(next: OpenRequest) => {
			const all = windowsRef.current;
			const before = stackedIds(all);
			const isOpen = all.some((each) => each.id === next.id);
			show(isOpen ? raised(all, next.id) : added(all, next));
			const ids = stackedIds(windowsRef.current);
			if (!sameIds(ids, before)) {
				writeEntry("push", { ids, back: before });
			}
		},
		[show],
	);

	const raise = useCallback(
		(id: string) => {
			const next = raised(windowsRef.current, id);
			if (next === windowsRef.current) return;
			show(next);
			// 新しく開いたわけではないので履歴は増やさず、URL だけ合わせる
			if (returningRef.current) return;
			writeEntry("replace", {
				ids: stackedIds(next),
				back: readEntry()?.back,
			});
		},
		[show],
	);

	const close = useCallback(
		(id: string) => {
			const closing = windowsRef.current.find((each) => each.id === id);
			if (closing === undefined) return;
			leaveImage(closing);
			const rest = windowsRef.current.filter((each) => each.id !== id);
			show(rest);
			// ほかに開いていれば、次に手前の小窓が自分でフォーカスを受け取る
			if (rest.length === 0) {
				const opener =
					closing.opener ?? linksRef.current.get(id)?.opener;
				opener?.focus({ preventScroll: true });
			}

			if (returningRef.current) return;
			const ids = stackedIds(rest);
			const back = readEntry()?.back;
			// 開く前の状態に戻るだけなら履歴も戻し、「戻る」の空振りを増やさない
			if (back && sameIds(back, ids)) {
				returningRef.current = true;
				history.back();
			} else writeEntry("replace", { ids, back });
		},
		[show],
	);

	useEffect(() => {
		// 読み込み直したときは、前に開いていたほかの小窓は戻さない
		writeEntry(
			"replace",
			{ ids: stackedIds(windowsRef.current) },
			initial?.href ?? location.href,
		);
		return onTraverse(() => {
			const current = stackedIds(windowsRef.current);
			const ids = readEntry()?.ids ?? [];
			if (returningRef.current) {
				returningRef.current = false;
				// 戻るのを待つあいだに、さらに開け閉めされていた
				if (!sameIds(ids, current)) {
					writeEntry("replace", { ids: current });
				}
				return;
			}
			const kept = windowsRef.current.filter((each) => {
				if (ids.includes(each.id)) return true;
				leaveImage(each);
				return false;
			});
			show(
				ids
					.reduce((all, id) => {
						const link = linksRef.current.get(id);
						const isOpen = all.some((each) => each.id === id);
						return isOpen || !link ? all : added(all, link);
					}, kept)
					.map((each) => ({
						...each,
						order: ids.indexOf(each.id) + 1,
					})),
			);
		});
	}, [initial?.href, show]);

	// タブの題名も、URL と同じ小窓に合わせる
	const frontTitle = windows
		.filter((each) => each.id.startsWith("/"))
		.sort((a, b) => b.order - a.order)[0]?.title;
	useEffect(() => {
		document.title = frontTitle
			? windowTitle(frontTitle)
			: SITE_PUBLIC_HANDLE;
	}, [frontTitle]);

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

	// スマホでは、開いているあいだ後ろのページを動かさない。CSS だけでは、中身が短くて
	// スクロールしない小窓や、小窓の外をなぞったときに、後ろへ伝わる端末がある
	useEffect(() => {
		if (!anyOpen) return;
		const hold = (event: TouchEvent) => {
			if (!isNarrow() || event.touches.length > 1) return;
			const target = event.target as Element;
			const body = target.closest(`.${styles.windowBody}`);
			const scrolls = body && body.scrollHeight > body.clientHeight;
			const slides = target.closest(`.${styles.phoneImages}`);
			if (!scrolls && !slides) event.preventDefault();
		};
		document.addEventListener("touchmove", hold, { passive: false });
		return () => document.removeEventListener("touchmove", hold);
	}, [anyOpen]);

	const topId = topmost(windows)?.id;
	const value = useMemo(
		() => ({
			open,
			close,
			register,
			openIds: new Set(windows.map((each) => each.id)),
		}),
		[open, close, register, windows],
	);

	return (
		<WindowsContext.Provider value={value}>
			{children}
			{topId === undefined ? null : (
				<button
					type="button"
					className={styles.outside}
					aria-label="閉じる"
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

type WindowLinkProps = {
	href: string;
	title: string;
	body: ReactNode;
	/** 名前の左に出すアイコン */
	icon?: string;
	kind?: OpenWindow["kind"];
};

/** 押すと小窓が開くリンク。別タブで開くなどの操作は、ふつうのリンクとして働く */
export function WindowLink({ href, title, body, icon, kind }: WindowLinkProps) {
	const { open, openIds, register } = useWindows();
	const linkRef = useRef<HTMLAnchorElement>(null);

	useEffect(
		() =>
			register({
				id: href,
				title,
				icon,
				body,
				kind,
				opener: linkRef.current ?? undefined,
			}),
		[register, href, title, icon, body, kind],
	);

	return (
		<NextLink
			ref={linkRef}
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
					icon,
					body,
					kind,
					opener: event.currentTarget,
					from: visiblePreview(event.currentTarget),
				});
			}}
		>
			<TitleIcon src={icon} />
			<span>{title}</span>
		</NextLink>
	);
}
