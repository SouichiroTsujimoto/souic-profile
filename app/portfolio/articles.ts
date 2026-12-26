export type ArticlePlatform = "zenn" | "unagi" | "qiita" | "note" | "blog";

export interface Article {
	platform: ArticlePlatform;
	url: string;
	title: string;
	emoji?: string;
	thumbnailUrl?: string;
	publishedAt: string;
	likes?: number;
	tags?: string[];
}

/**
 * 自動取得対象とするZennアカウント。
 * 配列に追加すれば複数アカウントの記事をマージできる。
 */
export const zennUsernames: string[] = ["wuhu1sland"];

/** Zennの記事スラッグに対応するunagiへの移行先。 */
export const zennArticleMigrations: Record<string, string> = {
	c32376acb60961: "https://unagi.wuhu1s.land/articles/kea-dhcp-lease-metrics",
	"7cf40a7758f874":
		"https://unagi.wuhu1s.land/articles/astrobit-moonbit-components",
	"334601d724aae2": "https://unagi.wuhu1s.land/articles/wireguard-wsl-remote",
};

/**
 * 手動で追加する記事（Zennから自動で取得できないもの）。
 * thumbnailUrl を省くと URL から OGP を自動取得する。
 */
export const manualArticles: Article[] = [
	{
		platform: "unagi",
		url: "https://unagi.wuhu1s.land/articles/mojo-max-sobel-filter",
		title: "MAXを使って、Mojoで書いたcustom opをPythonから呼び出す",
		publishedAt: "2026-12-10",
	},
	{
		platform: "unagi",
		url: "https://unagi.wuhu1s.land/articles/mojo-max-raytracing",
		title: "Mojo/MAXの勉強のためにレイトレーシングを実装してみた",
		publishedAt: "2026-12-06",
	},
	{
		platform: "unagi",
		url: "https://unagi.wuhu1s.land/articles/hello-unagi",
		title: "Vercel Go Runtime + Supabaseで、技術ブログを無料で動かす",
		publishedAt: "2026-08-11",
	},
	{
		platform: "blog",
		url: "https://techblog.lycorp.co.jp/ja/20251015a",
		title: "セキュリティプラットフォームのインターン体験記（インターンレポート）",
		publishedAt: "2025-10-15",
	},
	{
		platform: "blog",
		url: "https://blog.kmc.gr.jp/entry/2026/03/07/083240",
		title: "JANOG57ミーティングにKMC部員数名がNOCメンバーとして参加しました！",
		publishedAt: "2026-03-07",
	},
];
