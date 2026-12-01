"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

type PageTransitionContextValue = {
	shouldUseFallback: boolean;
	startTransition: () => void;
};

const PageTransitionContext = createContext<PageTransitionContextValue>({
	shouldUseFallback: false,
	startTransition: () => {},
});

export function PageTransitionProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const startTransition = useCallback(() => {}, []);

	const value = useMemo(
		() => ({ shouldUseFallback: false, startTransition }),
		[startTransition],
	);

	return (
		<PageTransitionContext.Provider value={value}>
			{children}
		</PageTransitionContext.Provider>
	);
}

export function usePageTransition() {
	return useContext(PageTransitionContext);
}
