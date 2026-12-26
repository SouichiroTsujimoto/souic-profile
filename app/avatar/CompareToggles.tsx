"use client";

import { useEffect, useRef } from "react";
import { COMPARE, type Choice, type CompareName, useCompare } from "./compare";
import styles from "./home.module.css";

function Choices<Name extends CompareName>({
	name,
	label,
	words,
}: {
	name: Name;
	label: string;
	words: Record<Choice<Name>, string>;
}) {
	const [chosen, choose] = useCompare(name);
	const options: readonly Choice<Name>[] = COMPARE[name];
	return (
		<fieldset>
			<legend>{label}</legend>
			{options.map((option) => (
				<button
					key={option}
					type="button"
					aria-pressed={option === chosen}
					onClick={() => choose(option)}
				>
					{words[option]}
				</button>
			))}
		</fieldset>
	);
}

/** 演出を見比べるためのボタン。決まったら、compare.ts ごと外す */
export default function CompareToggles() {
	const boxRef = useRef<HTMLDivElement>(null);
	const [previewMotion] = useCompare("previewMotion");

	useEffect(() => {
		const page = boxRef.current?.closest("main");
		if (page) page.dataset.previewMotion = previewMotion;
	}, [previewMotion]);

	return (
		<div ref={boxRef} className={styles.compare}>
			<Choices
				name="feet"
				label="足"
				words={{
					grounded: "常に接地",
					above: "めり込まない",
					free: "従来",
				}}
			/>
			<Choices
				name="previewMotion"
				label="プレビューの演出"
				words={{ on: "ON", off: "OFF" }}
			/>
		</div>
	);
}
