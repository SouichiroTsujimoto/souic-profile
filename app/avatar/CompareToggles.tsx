"use client";

import { useEffect, useRef } from "react";
import { type CompareName, useCompare } from "./compare";
import styles from "./home.module.css";

function Toggle({ name, label }: { name: CompareName; label: string }) {
	const [on, toggle] = useCompare(name);
	return (
		<button type="button" aria-pressed={on} onClick={toggle}>
			{label}: {on ? "ON" : "OFF"}
		</button>
	);
}

/** 演出を見比べるためのボタン。決まったら、compare.ts ごと外す */
export default function CompareToggles() {
	const boxRef = useRef<HTMLDivElement>(null);
	const [previewMotion] = useCompare("previewMotion");

	useEffect(() => {
		const page = boxRef.current?.closest("main");
		if (page) page.dataset.previewMotion = previewMotion ? "on" : "off";
	}, [previewMotion]);

	return (
		<div ref={boxRef} className={styles.compare}>
			<Toggle name="plantedFeet" label="靴底の接地" />
			<Toggle name="previewMotion" label="プレビューの演出" />
		</div>
	);
}
