import {
  Bell, ChartNoAxesColumn, ChevronDown, Factory, FlaskConical, Globe2, House,
  Megaphone, ShoppingCart, Truck, UserRound, UsersRound,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { changeDashboardLanguage } from "@/app/dashboard-actions";
import { departmentCatalog, departmentPath, type Department } from "@/lib/dashboard";
import type { DashboardCopy } from "@/lib/dashboard-copy";
import styles from "./dashboard.module.css";

const departmentIcons = {
  rd: FlaskConical,
  marketing: Megaphone,
  sales: ChartNoAxesColumn,
  production: Factory,
  logistics: Truck,
  purchasing: ShoppingCart,
  hr: UsersRound,
};

export function DepartmentIcon({ department }: { department: Department }) {
  const Icon = departmentIcons[department.id];
  return <Icon size={19} strokeWidth={1.8} aria-hidden="true" />;
}

function DepartmentNav({ department, copy }: { department: Department; copy: DashboardCopy }) {
  return (
    <details className={styles.departmentSelect}>
      <summary className={styles.navButton}>
        <DepartmentIcon department={department} />
        {copy.t(department.name)}
        <ChevronDown size={16} className={styles.chevron} aria-hidden="true" />
      </summary>
      <ul>
        {departmentCatalog.map((option) => (
          <li key={option.id}>
            <Link href={departmentPath(option)} aria-current={option.id === department.id ? "page" : undefined}>
              <DepartmentIcon department={option} />
              {copy.t(option.name)}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

function HeaderActions({ copy, asOf }: { copy: DashboardCopy; asOf?: string }) {
  const { t } = copy;
  const next = copy.locale === "en" ? "de" : "en";
  const language = next === "de" ? "Switch to German" : "Auf Englisch wechseln";
  return (
    <div className={styles.headerActions}>
      <form action={changeDashboardLanguage}>
        <button className={styles.languageButton} type="submit" name="locale" value={next} aria-label={language} title={language}>
          <Globe2 size={17} strokeWidth={1.8} aria-hidden="true" />
          <span data-current={copy.locale === "en" || undefined}>EN</span>
          <span data-current={copy.locale === "de" || undefined}>DE</span>
        </button>
      </form>
      <button type="button" className={styles.headerIconButton} popoverTarget="dashboard-notifications" aria-label={t("Notifications")}>
        <Bell size={23} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <div popover="auto" id="dashboard-notifications" className={styles.headerPopover} role="region" aria-label={t("Notifications")}>
        <h2>{t("Notifications")}</h2>
        <p>{asOf ? t("The {month} planning report is available.", { month: copy.longMonth(asOf) }) : t("No notifications yet.")}</p>
        {asOf && <Link href="/">{t("View overview")}</Link>}
      </div>
      <button type="button" className={styles.headerIconButton + " " + styles.profileButton} popoverTarget="dashboard-profile" aria-label={t("Profile")}>
        <UserRound size={22} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <div popover="auto" id="dashboard-profile" className={styles.headerPopover} role="region" aria-label={t("Profile")}>
        <h2>{t("Profile")}</h2>
        <p><strong>{t("NuTeX workspace")}</strong><br />{t("Dashboard viewer")}</p>
        <dl><dt>{t("Current language")}</dt><dd>{t(copy.locale === "en" ? "English" : "German")}</dd></dl>
      </div>
    </div>
  );
}

export function DashboardShell({ title, description, department, employees, asOf, copy, children }: {
  title: string;
  description: string;
  department?: Department;
  employees?: number | null;
  asOf?: string;
  copy: DashboardCopy;
  children: ReactNode;
}) {
  return (
    <div className={styles.shell} data-detail={department ? true : undefined}>
      <header className={styles.topBar}>
        <div className={styles.topBarInner}>
          <Link href="/" className={styles.brand}>
            <img src="/nutex-mark.svg" alt="" width={40} height={28} />
            NuTeX
          </Link>
          <HeaderActions asOf={asOf} copy={copy} />
        </div>
      </header>
      <main className={styles.main}>
        <header className={styles.pageHeading}>
          <h1>{title}</h1>
          <p>{description}</p>
        </header>
        <nav className={styles.navigation} aria-label={copy.t("Dashboard navigation")}>
          <Link className={styles.navButton} href="/" aria-current={department ? undefined : "page"}>
            <House size={18} strokeWidth={1.9} aria-hidden="true" />
            {copy.t("Home")}
          </Link>
          {department && <DepartmentNav key={department.id} department={department} copy={copy} />}
          {employees != null && (
            <span className={styles.employeeBadge}>
              <UsersRound size={19} strokeWidth={1.85} aria-hidden="true" />
              {copy.t("{count} employees", { count: copy.number(employees) })}
            </span>
          )}
          {department?.id === "rd" && asOf && (
            <a className={styles.navButton} href="#research-trends">
              <ChartNoAxesColumn size={18} strokeWidth={1.9} aria-hidden="true" />
              {copy.t("Charts")}
            </a>
          )}
          {asOf && <span className={styles.scenarioLabel}>{copy.t("Scenario data")} · <time dateTime={asOf}>{copy.month(asOf)}</time></span>}
        </nav>
        {children}
      </main>
    </div>
  );
}
