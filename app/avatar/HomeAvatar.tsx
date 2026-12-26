"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

// 画像を data URI で持つので、HTML には含めずブラウザだけで読み込む
const AvatarRig = dynamic(
	() => import("./rig/avatar-rig").then((module) => module.AvatarRig),
	{ ssr: false },
);

/** 線の上に立つアバター。大きさは CSS（.figure の幅）が決める */
export default function HomeAvatar() {
	const boxRef = useRef<HTMLDivElement>(null);
	const [size, setSize] = useState(0);

	useEffect(() => {
		const box = boxRef.current;
		if (box === null) return;
		const observer = new ResizeObserver(() => setSize(box.clientWidth));
		observer.observe(box);
		return () => observer.disconnect();
	}, []);

	return (
		<div ref={boxRef} className={styles.figure}>
			{size > 0 ? (
				<AvatarRig state="idle" size={size} label="アバターをつつく" />
			) : null}
		</div>
	);
}
