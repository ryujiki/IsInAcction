import { CalendarDays, CircleCheck, Database, Info, Laptop, Target, UsersRound } from "lucide-react";
import { adoptionExample } from "./kpi-examples";
import { DetailHeader, DetailTile, MethodLink } from "./kpi-detail-panel";
import { KpiTrendChart } from "./kpi-trend-chart";
import styles from "./kpi-detail.module.css";

export function AdoptionDetails({ onClose }: { onClose: () => void }) {
  const { eligiblePeople, peopleWithAccess, activePeople, rate, dataDate } = adoptionExample;

  return (
    <div className={styles.detail}>
      <DetailHeader
        icon={UsersRound}
        title="KI-Nutzung – Wird KI tatsächlich genutzt?"
        description="Wie viele Mitarbeitende nutzen die bereitgestellten KI-Anwendungen und wie entwickelt sich die Nutzung über die Zeit?"
        onClose={onClose}
      />

      <div className={styles.adoptionLayout}>
        <div className={styles.adoptionMain}>
          <div className={styles.tiles}>
            <DetailTile icon={UsersRound} value={eligiblePeople}>KI-relevante Personen</DetailTile>
            <DetailTile icon={Laptop} value={peopleWithAccess}>Mit KI-Zugang</DetailTile>
            <DetailTile icon={CircleCheck} value={activePeople}>Aktiv im Monat</DetailTile>
          </div>
          <KpiTrendChart caption="Entwicklung der KI-Nutzung" series={adoptionExample.trend} />
        </div>

        <aside className={styles.management} aria-label="Managementhinweis zur KI-Nutzung">
          <h4><Target size={25} strokeWidth={1.8} aria-hidden="true" /> Managementhinweis</h4>
          <p>Die Nutzung ist im Beispiel gestiegen. Ob dadurch bessere Arbeitsergebnisse entstehen, muss zusätzlich geprüft werden.</p>
        </aside>
      </div>

      <footer className={styles.metadata} aria-label="Messdaten zur KI-Nutzung">
        <span><UsersRound size={18} aria-hidden="true" /><span><strong>Grundgesamtheit</strong> {eligiblePeople} Personen</span></span>
        <span><CalendarDays size={18} aria-hidden="true" /><span><strong>Datenstand</strong> {dataDate}</span></span>
        <span><Database size={18} aria-hidden="true" /> Simulierte Beispieldaten</span>
        <MethodLink icon={Info} label="Wer gilt als aktiver Nutzer?" title="Aktive Nutzung im Messmonat">
          <p>Für diese Beispieldaten gilt eine Person als aktiv, wenn sie im Messmonat mindestens eine bereitgestellte KI-Anwendung genutzt hat.</p>
          <p>Im Beispiel sind {activePeople} von {eligiblePeople} KI-relevanten Personen aktiv.</p>
        </MethodLink>
        <MethodLink label="Messgrundlage anzeigen" title="Messgrundlage der KI-Nutzung">
          <p>Die Nutzungsquote bezieht sich auf alle {eligiblePeople} KI-relevanten Personen. Davon haben {peopleWithAccess} Zugang zu einer KI-Anwendung.</p>
          <p className={styles.formula}>{activePeople} ÷ {eligiblePeople} × 100 = {rate} %</p>
          <p>Der Verlauf von Mai bis Oktober und der Datenstand vom {dataDate} gehören zu den simulierten Beispieldaten.</p>
        </MethodLink>
      </footer>
    </div>
  );
}
