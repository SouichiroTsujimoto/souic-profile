"use client";

import { useCallback, useSyncExternalStore } from "react";

/** 見比べるための切り替え。どちらにするか決まったら、名前ごと消す */
const DEFAULTS = {
	/** プレビューが線の向こうからせり上がる */
	previewMotion: true,
	/** 靴底が地面から離れず、足が伸び縮みする */
	plantedFeet: true,
};
export type CompareName = keyof typeof DEFAULTS;

const storageKey = (name: CompareName) => `homeCompare:${name}`;
const listeners = new Set<() => void>();
const chosen = new Map<CompareName, boolean>();

function read(name: CompareName): boolean {
	const known = chosen.get(name);
	if (known !== undefined) return known;
	let on = DEFAULTS[name];
	try {
		const saved = localStorage.getItem(storageKey(name));
		if (saved !== null) on = saved === "on";
	} catch {}
	chosen.set(name, on);
	return on;
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function useCompare(name: CompareName): [boolean, () => void] {
	const on = useSyncExternalStore(
		subscribe,
		() => read(name),
		() => DEFAULTS[name],
	);
	const toggle = useCallback(() => {
		const next = !read(name);
		chosen.set(name, next);
		try {
			localStorage.setItem(storageKey(name), next ? "on" : "off");
		} catch {}
		for (const listener of listeners) listener();
	}, [name]);
	return [on, toggle];
}
