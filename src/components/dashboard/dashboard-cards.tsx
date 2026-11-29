import type { ReactNode } from "react";
import { ArrowRight, Info } from "lucide-react";
import type { DashboardCopy } from "@/lib/dashboard-copy";
import type { summarizePeople } from "@/lib/dashboard-scenario";
import styles from "./dashboard.module.css";

type People = ReturnType<typeof summarizePeople>;

export function Card({ title, help, description, className, headerAside, copy, children }: {
  title: string;
  help?: string;
  description?: string;
  className?: string;
  headerAside?: ReactNode;
  copy: DashboardCopy;
  children: ReactNode;
}) {
  const heading = copy.t(title);
  return (
    <section className={className ? styles.card + " " + className : styles.card}>
      <header className={styles.cardHeader}>
        <div className={styles.cardTitle}>
          <h2>{heading}</h2>
          {help && (
            <details className={styles.info}>
              <summary aria-label={copy.t("About {topic}", { topic: heading })}><Info size={19} strokeWidth={1.65} aria-hidden="true" /></summary>
              <p>{copy.t(help)}</p>
            </details>
          )}
        </div>
        {headerAside}
      </header>
      {description && <p className={styles.cardDescription}>{copy.t(description)}</p>}
      {children}
    </section>
  );
}

export function DashboardUnavailable({ copy }: { copy: DashboardCopy }) {
  return (
    <Card title="Dashboard data is unavailable" copy={copy}>
      <p className={styles.cardDescription} role="status">{copy.t("The SQLite planning report could not be loaded.")}</p>
    </Card>
  );
}

export function SatisfactionCard({ satisfaction, className, copy }: { satisfaction: People["satisfaction"]; className?: string; copy: DashboardCopy }) {
  const { value, responses } = satisfaction;
  const score = value === null ? "—" : copy.rating(value) + " / 5";
  const arc = "M 18 108 A 92 92 0 0 1 202 108";
  const help = copy.t("Average rating on a scale from one to five. The company score averages all individual responses.")
    + (responses === null ? "" : " " + copy.t("{count} responses", { count: copy.number(responses) }) + ".");

  return (
    <Card title="AI Satisfaction" className={className} help={help} copy={copy}>
      <div className={styles.satisfactionBody}>
        <div className={styles.gauge}>
          <svg viewBox="0 0 220 120" fill="none" aria-hidden="true">
            <path d={arc} stroke="var(--gauge-track)" strokeWidth="20" strokeLinecap="round" />
            {value !== null && value > 0 && (
              <path
                d={arc} stroke="var(--dashboard-blue)" strokeWidth="20" strokeLinecap="round"
                pathLength="100" strokeDasharray={(value / 5) * 100 + " 100"}
              />
            )}
          </svg>
          <strong>{score}</strong>
        </div>
        <p>{copy.t(value === null ? "No rating reported." : "Employee satisfaction with AI tools.")}</p>
      </div>
    </Card>
  );
}

const skillColors = ["#58a6f2", "#39cdc8", "#ac6bf0", "#cbd4e1"];

export function SkillsCard({ skills, copy, organization = false, className }: {
  skills: People["skills"];
  copy: DashboardCopy;
  organization?: boolean;
  className?: string;
}) {
  const { total, categories } = skills;
  let cumulative = 0;
  const segments = categories.map(({ percent }, index) => {
    const start = cumulative;
    cumulative += percent ?? 0;
    return skillColors[index % skillColors.length] + " " + start + "% " + cumulative + "%";
  });

  return (
    <Card
      title="Self-reported Gen AI Skills"
      description={organization ? "How do employees rate their AI skills?" : undefined}
      help="Each share uses the number of skill responses in the current view. Shares are rounded to whole percentages."
      className={className}
      copy={copy}
    >
      {categories.length === 0 ? (
        <p className={styles.emptyCard}>{copy.t("No skills breakdown reported.")}</p>
      ) : (
        <div className={styles.skillsBody} data-organization={organization || undefined}>
          <div className={styles.donut} style={total && segments.length > 1 ? { backgroundImage: "conic-gradient(" + segments.join(", ") + ")" } : total ? { backgroundColor: skillColors[0] } : undefined}>
            <div>
              <strong>{copy.number(total)}</strong>
              <span>{copy.t("employees")}</span>
            </div>
          </div>
          <ul className={styles.skillLegend}>
            {categories.map(({ category, percent, count }, index) => (
              <li key={category}>
                <span className={styles.skillDot} style={{ backgroundColor: skillColors[index % skillColors.length] }} />
                <span>{copy.t(category)}</span>
                <strong>{copy.percent(percent)}</strong>
                <span className={styles.skillCount}>{copy.number(count)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function ToolRanking({ tools, options = [], className, copy }: {
  tools: People["tools"];
  options?: readonly { name: string; purpose: string }[];
  className?: string;
  copy: DashboardCopy;
}) {
  const ranked = tools.filter((tool) => tool.rate !== null).sort((first, second) =>
    (second.rate ?? 0) - (first.rate ?? 0) || first.category.localeCompare(second.category));
  const most = ranked.slice(0, 3);
  const least = ranked.slice(Math.max(most.length, ranked.length - 3)).reverse();
  const groups = options.length > 0 ? [["Most Used", most]] as const : [["Most Used", most], ["Least Used", least]] as const;

  return (
    <Card title="AI Tool Usage" className={className} help="Percentage of employees using each tool. Employees may use more than one tool." copy={copy}>
      {ranked.length === 0 && <p className={styles.emptyCard}>{copy.t("No tool usage reported.")}</p>}
      {(ranked.length > 0 || options.length > 0) && (
        <div className={styles.ranking}>
          {groups.map(([title, group]) => group.length > 0 && (
            <section key={title} className={styles.rankingGroup}>
              <h3>{copy.t(title)}</h3>
              <ul>
                {group.map((tool) => (
                  <li key={tool.category}>
                    <span>{copy.t(tool.category)}</span>
                    <strong>{copy.percent(tool.rate)}</strong>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {options.length > 0 && (
            <section className={styles.rankingGroup}>
              <h3>{copy.t("Tools to evaluate")}</h3>
              <ul>
                {options.map(({ name, purpose }) => (
                  <li key={name} className={styles.toolOption}>
                    <strong>{name}</strong>
                    <small>{copy.t(purpose)}</small>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Card>
  );
}

export function CycleLegend({ copy }: { copy: DashboardCopy }) {
  return <div className={styles.cycleLegend}><span>{copy.t("Before AI")}</span><span>{copy.t("With AI")}</span></div>;
}

export function CycleBars({ copy, rows, unit = "days" }: {
  copy: DashboardCopy;
  rows: readonly { category: string; before: number | null; withAi: number | null }[];
  unit?: "hours" | "days";
}) {
  const scale = Math.max(1, ...rows.flatMap(({ before, withAi }) => [before ?? 0, withAi ?? 0]));
  const format = unit === "days" ? copy.days : copy.hours;
  return (
    <ul className={styles.cycleRows}>
      {rows.map(({ category, before, withAi }) => (
        <li key={category}>
          <strong>{copy.t(category)}</strong>
          <span className={styles.cycleBars} aria-hidden="true">
            <i style={{ width: (before ?? 0) / scale * 100 + "%" }} />
            <i style={{ width: (withAi ?? 0) / scale * 100 + "%" }} />
          </span>
          <span className={styles.cycleValues}>
            <span className="sr-only">{copy.t("Before AI")} </span>
            <span>{format(before)}</span>
            <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">{copy.t("With AI")} </span>
            <strong>{format(withAi)}</strong>
          </span>
        </li>
      ))}
    </ul>
  );
}
