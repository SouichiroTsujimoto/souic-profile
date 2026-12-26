import { TransitionLink } from "@/app/components/TransitionLink";
import { careerEvents } from "@/app/portfolio/careerEvents";
import styles from "./home.module.css";

/** 小窓に出す経歴 */
export default function CareerSummary() {
	return (
		<>
			<dl className={styles.facts}>
				{careerEvents.map((event) => (
					<div key={`${event.date}-${event.title}`}>
						<dt>{event.date}</dt>
						<dd>
							{event.link ? (
								<a
									href={event.link}
									target="_blank"
									rel="noreferrer"
								>
									{event.title}
								</a>
							) : (
								event.title
							)}
							{event.description ? (
								<p>{event.description}</p>
							) : null}
						</dd>
					</div>
				))}
			</dl>
			<ul className={styles.windowLinks}>
				<li>
					<TransitionLink href="/portfolio/career">
						経歴ページを開く
					</TransitionLink>
				</li>
			</ul>
		</>
	);
}
