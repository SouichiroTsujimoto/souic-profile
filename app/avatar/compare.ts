"use client";

import { useCallback, useSyncExternalStore } from "react";

/** 見比べるための選択肢。先頭が最初の状態。どれにするか決まったら、名前ごと消す */
export const COMPARE = {
	/** アバターの足 */
	feet: ["grounded", "above", "free"],
	/** プレビューが線の向こうからせり上がる */
	previewMotion: ["on", "off"],
} as const;

export type CompareName = keyof typeof COMPARE;
export type Choice<Name extends CompareName> = (typeof COMPARE)[Name][number];

const storageKey = (name: CompareName) => `homeCompare:${name}`;
const listeners = new Set<() => void>();
const chosen = new Map<CompareName, string>();

function read(name: CompareName): string {
	const known = chosen.get(name);
	if (known !== undefined) return known;
	const options: readonly string[] = COMPARE[name];
	let choice = options[0];
	try {
		const saved = localStorage.getItem(storageKey(name));
		if (saved !== null && options.includes(saved)) choice = saved;
	} catch {}
	chosen.set(name, choice);
	return choice;
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function useCompare<Name extends CompareName>(name: Name) {
	const choice = useSyncExternalStore(
		subscribe,
		() => read(name),
		() => COMPARE[name][0],
	) as Choice<Name>;
	const choose = useCallback(
		(next: Choice<Name>) => {
			chosen.set(name, next);
			try {
				localStorage.setItem(storageKey(name), next);
			} catch {}
			for (const listener of listeners) listener();
		},
		[name],
	);
	return [choice, choose] as const;
}
