import { Info, Layers, Network, Settings, Timer } from "lucide-react";
import { integrationExample } from "./kpi-examples";
import { DetailHeader, DetailTile } from "./kpi-detail-panel";
import styles from "./kpi-detail.module.css";

export function IntegrationDetails({ onClose }: { onClose: () => void }) {
  const { integratedProcesses, definedProcesses, projects, timeSavings } = integrationExample;

  return (
    <div className={styles.detail}>
      <DetailHeader
        icon={Network}
        title="Prozessintegration – KI im operativen Einsatz"
        description="Wo ist KI bereits fest in unseren Geschäftsprozessen verankert und welchen Nutzen zeigt sie?"
        onClose={onClose}
      />

      <div className={styles.tiles}>
        <DetailTile icon={Settings} value={`${integratedProcesses} von ${definedProcesses}`}>
          produktive Prozesse
        </DetailTile>
        <DetailTile icon={Layers} value="KI-Projekte">
          {projects.map(({ count, stage }) => `${count} ${stage}`).join(" · ")}
        </DetailTile>
        <DetailTile icon={Timer} value={`${timeSavings} %`}>
          gemessene Zeitersparnis in untersuchten Prozessen
        </DetailTile>
      </div>

      <p className={styles.note}>
        <Info size={20} strokeWidth={1.8} aria-hidden="true" />
        Eine hohe Integrationsquote zeigt die Verbreitung von KI in Prozessen. Der wirtschaftliche Nutzen ist separat zu bewerten.
      </p>
    </div>
  );
}
