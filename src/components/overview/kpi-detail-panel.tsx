import { ExternalLink, X, type LucideIcon } from "lucide-react";
import { useId, useRef, type ReactNode } from "react";
import styles from "./kpi-detail.module.css";

export function DetailHeader({ icon: Icon, title, description, onClose }: {
  icon: LucideIcon;
  title: string;
  description: string;
  onClose: () => void;
}) {
  return (
    <header className={styles.header}>
      <span className={styles.headerIcon}>
        <Icon aria-hidden="true" strokeWidth={1.8} />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <button type="button" className={styles.close} aria-label="Details schließen" onClick={onClose}>
        <X size={21} aria-hidden="true" />
      </button>
    </header>
  );
}

export function DetailTile({ icon: Icon, value, children }: {
  icon: LucideIcon;
  value: string | number;
  children: ReactNode;
}) {
  return (
    <div className={styles.tile}>
      <Icon className={styles.tileIcon} strokeWidth={1.8} aria-hidden="true" />
      <div>
        <strong className={styles.tileValue}>{value}</strong>
        <div className={styles.tileLabel}>{children}</div>
      </div>
    </div>
  );
}

export function MethodLink({ label, title, children, icon: Icon = ExternalLink }: {
  label: string;
  title: string;
  children: ReactNode;
  icon?: LucideIcon;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className={styles.methodLink}
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Icon size={17} aria-hidden="true" />
        <span>{label}</span>
      </button>
      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby={titleId}>
        <div className={styles.dialogHeader}>
          <h3 id={titleId}>{title}</h3>
          <form method="dialog">
            <button className={styles.close} type="submit" aria-label="Messgrundlage schließen">
              <X size={21} aria-hidden="true" />
            </button>
          </form>
        </div>
        <div className={styles.dialogBody}>{children}</div>
      </dialog>
    </>
  );
}
