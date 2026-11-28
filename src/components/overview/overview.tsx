"use client";

import { useEffect, useState } from "react";
import type { ReadinessResponse } from "@/lib/readiness";
import { AdoptionDetails } from "./adoption-details";
import { IntegrationDetails } from "./integration-details";
import { KpiAccordion } from "./kpi-accordion";
import { adoptionExample, integrationExample } from "./kpi-examples";
import { ReadinessDetails } from "./readiness-details";

type ReadinessState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: ReadinessResponse };

const panelMessage = "flex min-h-20 flex-wrap items-center gap-3 text-base leading-relaxed text-muted";

function ReadinessPanel({ state, onRetry }: { state: ReadinessState; onRetry: () => void }) {
  if (state.status === "loading") {
    return <p className={panelMessage} role="status">Bewertungen werden geladen …</p>;
  }

  if (state.status === "error") {
    return (
      <div className={panelMessage}>
        <p role="alert">Die Bewertungen zur KI-Bereitschaft konnten nicht geladen werden.</p>
        <button
          type="button"
          className="cursor-pointer rounded-lg border border-frame bg-blue-50 px-3 py-1.5 font-semibold text-accent hover:bg-blue-100"
          onClick={onRetry}
        >
          Erneut versuchen
        </button>
      </div>
    );
  }

  return state.data.metrics.length > 0
    ? <ReadinessDetails data={state.data} />
    : <p className={panelMessage} role="status">Für die KI-Bereitschaft liegt noch keine Bewertung vor.</p>;
}

export function Overview() {
  const [state, setState] = useState<ReadinessState>({ status: "loading" });
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReadiness() {
      try {
        const response = await fetch("/api/readiness", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`Readiness request returned ${response.status}`);
        const data: ReadinessResponse = await response.json();
        if (!controller.signal.aborted) setState({ status: "ready", data });
      } catch {
        if (!controller.signal.aborted) setState({ status: "error" });
      }
    }

    void loadReadiness();
    return () => controller.abort();
  }, [request]);

  const data = state.status === "ready" ? state.data : null;

  function retry() {
    setState({ status: "loading" });
    setRequest((current) => current + 1);
  }

  return (
    <>
      <p className="mt-3 mb-3 flex items-center justify-end gap-2 pr-1 text-xs leading-tight font-medium text-muted sm:text-[.81rem]">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent/65" />
        {data?.isSimulated === false && data.dataSource === "operational"
          ? "Nutzung und Integration · Simulierte Beispieldaten"
          : "Simulierte Beispieldaten"}
      </p>
      <KpiAccordion
        initialId="readiness"
        items={[
          {
            id: "readiness",
            title: "Sind wir bereit?",
            subtitle: "KI-Bereitschaft",
            description: "Daten, Technik, Menschen und geschäftlicher Nutzen.",
            score: data?.overallScore ?? null,
            change: data?.changePercentagePoints ?? null,
            panel: () => <ReadinessPanel state={state} onRetry={retry} />,
          },
          {
            id: "adoption",
            title: "Wird KI genutzt?",
            subtitle: "KI-Nutzung",
            description: `${adoptionExample.activePeople} von ${adoptionExample.eligiblePeople} berechtigten Mitarbeitenden nutzen KI.`,
            score: adoptionExample.rate,
            change: adoptionExample.change,
            panel: (onClose) => <AdoptionDetails onClose={onClose} />,
          },
          {
            id: "integration",
            title: "Ist KI im Arbeitsalltag?",
            subtitle: "Prozessintegration",
            description: `${integrationExample.integratedProcesses} von ${integrationExample.definedProcesses} definierten Geschäftsprozessen nutzen KI.`,
            score: integrationExample.rate,
            change: integrationExample.change,
            panel: (onClose) => <IntegrationDetails onClose={onClose} />,
          },
        ]}
      />
    </>
  );
}
