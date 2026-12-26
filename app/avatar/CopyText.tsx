"use client";

import { useCopyWithFeedback } from "@/app/hooks/useCopyWithFeedback";
import styles from "./home.module.css";

/** 押すとコピーできる文字 */
export default function CopyText({
	value,
	noun,
}: { value: string; noun: string }) {
	const { copy, copiedKey, liveMessage } = useCopyWithFeedback();

	return (
		<>
			<button
				type="button"
				className={styles.copy}
				onClick={() => copy(value, value, `${noun}をコピーしました`)}
				aria-label={`${noun} ${value} をコピー`}
			>
				{value}
			</button>
			{copiedKey === value ? (
				<span className={styles.date} aria-hidden="true">
					コピーしました
				</span>
			) : null}
			<span className="sr-only" aria-live="polite">
				{liveMessage}
			</span>
		</>
	);
}
