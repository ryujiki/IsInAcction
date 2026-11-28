"use client";

import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import styles from "./overview.module.css";

type KpiItem = {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  score: number | null;
  change: number | null;
  panel: (onClose: () => void) => ReactNode;
};

function ProgressRing({ id, value, reduceMotion }: { id: string; value: number | null; reduceMotion: boolean }) {
  return (
    <span className={styles.ring}>
      <svg viewBox="0 0 120 120" fill="none" aria-hidden="true" focusable="false">
        <circle className={styles.ringTrack} cx="60" cy="60" r="53" />
        {value !== null && value > 0 && (
          <motion.circle
            className={styles.ringValue}
            cx="60"
            cy="60"
            r="53"
            pathLength="100"
            strokeDasharray="100 100"
            initial={{ strokeDashoffset: 100 }}
            animate={{ strokeDashoffset: 100 - value }}
            transition={{ duration: reduceMotion ? 0 : .31, ease: "easeOut" }}
            transform="rotate(-90 60 60)"
          />
        )}
      </svg>
      <span id={id} className={styles.ringNumber}>
        {value === null ? <><span aria-hidden="true">—</span><span className="sr-only">Gesamtwert offen</span></> : `${value}%`}
      </span>
    </span>
  );
}

function ChangeBadge({ value }: { value: number }) {
  const change = value > 0 ? `+${value}` : value;

  return (
    <span className={styles.change} data-direction={Math.sign(value)}>
      {value > 0 && <ArrowUp size={16} aria-hidden="true" />}
      {value < 0 && <ArrowDown size={16} aria-hidden="true" />}
      <span aria-hidden="true">{change} pp</span>
      <span className="sr-only">{change} Prozentpunkte</span>
    </span>
  );
}

function KpiCard({ item, triggerId, panelId, expanded, reduceMotion, onToggle }: {
  item: KpiItem;
  triggerId: string;
  panelId: string;
  expanded: boolean;
  reduceMotion: boolean;
  onToggle: () => void;
}) {
  const titleId = `${triggerId}-title`;
  const scoreId = `${triggerId}-score`;
  const contextId = `${triggerId}-context`;

  return (
    <h2 className={styles.cardHeading}>
      <button
        type="button"
        id={triggerId}
        className={styles.card}
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-labelledby={titleId}
        aria-describedby={`${scoreId} ${contextId}`}
        onClick={onToggle}
      >
        <ProgressRing id={scoreId} value={item.score} reduceMotion={reduceMotion} />
        <span className={styles.cardBody}>
          <span id={titleId} className={styles.cardTitle}>{item.title}</span>
          <span id={contextId} className="flex flex-col items-start gap-1.5">
            <span className={styles.cardSubtitle}>{item.subtitle}</span>
            {item.change !== null && <ChangeBadge value={item.change} />}
            <span className={styles.cardDescription}>{item.description}</span>
          </span>
        </span>
        <ChevronDown className={styles.chevron} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </h2>
  );
}

function KpiPanel({ children, labelledBy, column, reduceMotion }: {
  children: ReactNode;
  labelledBy: string;
  column: number;
  reduceMotion: boolean;
}) {
  const isPresent = useIsPresent();

  return (
    <motion.section
      aria-labelledby={labelledBy}
      aria-hidden={!isPresent || undefined}
      inert={!isPresent}
      className="-mx-2 overflow-hidden px-2"
      initial={reduceMotion ? false : { height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1, transition: { duration: reduceMotion ? 0 : .19, ease: "easeOut" } }}
      exit={{ height: 0, opacity: 0, transition: { duration: reduceMotion ? 0 : .15, ease: "easeIn" } }}
    >
      <div className={styles.panelSpacing}>
        <div className={styles.panel} data-column={column}>
          {children}
        </div>
      </div>
    </motion.section>
  );
}

export function KpiAccordion({ items, initialId }: { items: KpiItem[]; initialId: string }) {
  const [activeId, setActiveId] = useState<string | null>(initialId);
  const instanceId = useId();
  const panelId = `${instanceId}-details`;
  const reduceMotion = Boolean(useReducedMotion());
  const activeColumn = items.findIndex((item) => item.id === activeId);
  const activeItem = items[activeColumn];

  return (
    <section className={styles.accordion} aria-label="Kennzahlen zur KI-Einführung">
      <div className={styles.cards}>
        {items.map((item) => (
          <KpiCard
            key={item.id}
            item={item}
            triggerId={`${instanceId}-${item.id}-trigger`}
            panelId={panelId}
            expanded={item.id === activeId}
            reduceMotion={reduceMotion}
            onToggle={() => setActiveId((current) => current === item.id ? null : item.id)}
          />
        ))}
      </div>

      <div id={panelId}>
        <AnimatePresence initial={false} mode="wait">
          {activeItem && (
            <KpiPanel
              key={activeItem.id}
              labelledBy={`${instanceId}-${activeItem.id}-trigger`}
              column={activeColumn + 1}
              reduceMotion={reduceMotion}
            >
              {activeItem.panel(() => {
                document.getElementById(`${instanceId}-${activeItem.id}-trigger`)?.focus();
                setActiveId(null);
              })}
            </KpiPanel>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
