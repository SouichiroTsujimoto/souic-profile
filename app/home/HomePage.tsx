import ThemeToggle from "@/app/components/ThemeToggle";
import { PORTFOLIO_SECTION_ID } from "@/app/lib/homePortfolioNav";
import { SITE_CONTACT_EMAIL, SITE_PUBLIC_HANDLE } from "@/app/lib/siteProfile";
import { getArticles } from "@/app/portfolio/lib/fetchArticles";
import { type Project, projects } from "@/app/portfolio/projects";
import Image from "next/image";
import { Suspense } from "react";
import CareerSummary from "./CareerSummary";
import CopyText from "./CopyText";
import HomeAvatar from "./HomeAvatar";
import HomePreview from "./HomePreview";
import HomeTitle from "./HomeTitle";
import HomeWindows, { WindowLink } from "./HomeWindows";
import MagneticCursor from "./MagneticCursor";
import OpenPortfolioScroll from "./OpenPortfolioScroll";
import ProfileSummary from "./ProfileSummary";
import SiteIcon from "./SiteIcon";
import WorkSummary from "./WorkSummary";
import styles from "./home.module.css";

/** id 0 は一覧に出さない空の項目 */
const works = projects.filter((project) => project.id !== 0);

const articleMonth = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}`;
};

/** 小窓で開く項目。パスは、そのまま共有できるURLになる */
const profile = {
  href: "/portfolio/profile",
  title: "プロフィール",
  body: <ProfileSummary />,
  kind: "avatar",
} as const;
const career = {
  href: "/portfolio/career",
  title: "経歴",
  body: <CareerSummary />,
} as const;
const workWindow = (work: Project) => ({
  href: `/portfolio/${work.path}`,
  title: work.title,
  icon: work.icon,
  body: <WorkSummary work={work} />,
});

/** opened は、最初から開いておく小窓のパス */
export default async function HomePage({ opened }: { opened?: string }) {
  const articles = await getArticles();
  const initial = [profile, career, ...works.map(workWindow)].find(
    (each) => each.href === opened,
  );

  return (
    <main className={styles.page}>
      <Suspense fallback={null}>
        <OpenPortfolioScroll />
      </Suspense>
      <ThemeToggle />

      <HomeWindows initial={initial}>
        <div className={styles.sheet}>
          <header className={styles.header}>
            <HomeTitle />
            <ul className={styles.list}>
              <li>
                <WindowLink {...profile} />
              </li>
              <li>
                <WindowLink {...career} />
              </li>
            </ul>
          </header>

          <section
            id={PORTFOLIO_SECTION_ID}
            className={styles.works}
            aria-labelledby="home-works"
          >
            <h2 id="home-works" className={styles.heading}>
              作ったもの
            </h2>
            <ul className={styles.list}>
              {works.map((work) => (
                <li key={work.id}>
                  <WindowLink {...workWindow(work)} />
                  <span className={styles.date}>{work.year}</span>
                  <HomePreview src={work.images[0]} />
                </li>
              ))}
            </ul>
          </section>

          <HomeAvatar />

          <ul className={styles.accounts}>
            <li>
              GitHub{" "}
              <a
                href="https://github.com/SouichiroTsujimoto"
                target="_blank"
                rel="noreferrer"
              >
                SouichiroTsujimoto
              </a>
            </li>
            <li>
              X{" "}
              <a
                href="https://x.com/wuhu1sland"
                target="_blank"
                rel="noreferrer"
              >
                {SITE_PUBLIC_HANDLE}
              </a>
            </li>
            <li>
              mail <CopyText value={SITE_CONTACT_EMAIL} noun="メールアドレス" />
            </li>
          </ul>

          <div className={styles.ground} />

          <aside className={styles.aside}>
            <a
              className={styles.banner}
              href="https://unagi.wuhu1s.land/"
              target="_blank"
              rel="noreferrer"
            >
              <Image src="/banner-eyes.webp" alt="" width={128} height={40} />
              <span>unagi</span>
            </a>
            {/*<p className={styles.caption}>技術ブログ</p>*/}
          </aside>

          {articles.length > 0 ? (
            <section
              className={styles.articles}
              aria-labelledby="home-articles"
            >
              <h2 id="home-articles" className={styles.heading}>
                記事
              </h2>
              <ul className={styles.list}>
                {articles.map((article) => (
                  <li key={article.url}>
                    <a href={article.url} target="_blank" rel="noreferrer">
                      <SiteIcon url={article.url} />
                      <span>{article.title}</span>
                    </a>
                    <span className={styles.date}>
                      {articleMonth(article.publishedAt)}
                    </span>
                    <HomePreview
                      src={article.thumbnailUrl}
                      emoji={article.emoji}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </HomeWindows>
      <p className={styles.credit}>
        inspired by{" "}
        <a href="https://usada.sakura.vg/" target="_blank" rel="noreferrer">
          https://usada.sakura.vg/
        </a>
      </p>
      <MagneticCursor />
    </main>
  );
}
