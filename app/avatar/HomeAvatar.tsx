"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
	inviteAvatar,
	removeAvatar,
	resizeAvatar,
	settleAvatarAt,
} from "./avatarDock";
import { useCompare } from "./compare";
import styles from "./home.module.css";

// 画像を data URI で持つので、HTML には含めずブラウザだけで読み込む
const AvatarRig = dynamic(
	() => import("./rig/avatar-rig").then((module) => module.AvatarRig),
	{ ssr: false },
);

/** 線の上に立つアバター。大きさは CSS（.figure の幅）が決める */
export default function HomeAvatar() {
	const boxRef = useRef<HTMLDivElement>(null);
	const [host, setHost] = useState<HTMLElement | null>(null);
	const [size, setSize] = useState(0);
	const [plantedFeet] = useCompare("plantedFeet");

	useEffect(() => {
		const box = boxRef.current;
		if (box === null) return;
		setHost(settleAvatarAt(box));
		const observer = new ResizeObserver(() => {
			resizeAvatar(box.clientWidth);
			setSize(box.clientWidth);
		});
		observer.observe(box);
		return () => {
			observer.disconnect();
			removeAvatar();
		};
	}, []);

	return (
		<div ref={boxRef} className={styles.figure}>
			{host !== null && size > 0
				? createPortal(
						<AvatarRig
							state="idle"
							size={size}
							label="アバターをつつく"
							plantedFeet={plantedFeet}
						/>,
						host,
					)
				: null}
		</div>
	);
}

/** 小窓の右下。小窓が開いているあいだ、アバターがここへ来る */
export function AvatarSeat({ onPress }: { onPress: () => void }) {
	const seatRef = useRef<HTMLDivElement>(null);
	const onPressRef = useRef(onPress);
	onPressRef.current = onPress;

	// 描く前に動かし始める。閉じるときは、小窓が消える前に送り出す
	useLayoutEffect(() => {
		const seat = seatRef.current;
		if (seat === null) return;
		// アバターは React の上では線の上の子なので、押されたことは DOM で受け取る
		const press = () => onPressRef.current();
		seat.addEventListener("pointerdown", press, { capture: true });
		const sendHome = inviteAvatar(seat);
		return () => {
			seat.removeEventListener("pointerdown", press, { capture: true });
			sendHome();
		};
	}, []);

	return <div ref={seatRef} className={styles.seat} />;
}
