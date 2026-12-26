"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./home.module.css";

const STORAGE_KEY = "homePreviewMotion";

/**
 * プレビューがせり上がる演出の ON/OFF。見比べるためのもので、決まったら外せる
 * （外すときは、home.module.css の data-preview-motion の規則も消す）
 */
export default function PreviewMotionToggle() {
	const buttonRef = useRef<HTMLButtonElement>(null);
	const [on, setOn] = useState(true);

	useEffect(() => {
		try {
			setOn(localStorage.getItem(STORAGE_KEY) !== "off");
		} catch {}
	}, []);

	useEffect(() => {
		const page = buttonRef.current?.closest("main");
		if (page) page.dataset.previewMotion = on ? "on" : "off";
	}, [on]);

	const toggle = () => {
		setOn(!on);
		try {
			localStorage.setItem(STORAGE_KEY, on ? "off" : "on");
		} catch {}
	};

	return (
		<button
			ref={buttonRef}
			type="button"
			className={styles.motionToggle}
			aria-pressed={on}
			onClick={toggle}
		>
			プレビューの演出: {on ? "ON" : "OFF"}
		</button>
	);
}
