/** トップページの作品一覧 */
export const PORTFOLIO_SECTION_ID = "about";

export const OPEN_PORTFOLIO_QUERY_KEY = "openPortfolio";
export const OPEN_PORTFOLIO_QUERY_VALUE = "1";

/** 旧 `/portfolio` からのリダイレクト用（作品一覧へスクロール） */
export function homePortfolioListHref(): string {
	return `/?${OPEN_PORTFOLIO_QUERY_KEY}=${OPEN_PORTFOLIO_QUERY_VALUE}`;
}
