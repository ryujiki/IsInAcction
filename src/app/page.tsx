import { DashboardUnavailable } from "@/components/dashboard/dashboard-cards";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EnterpriseDashboard } from "@/components/dashboard/enterprise-dashboard";
import { loadDashboardScenario } from "@/server/dashboard";
import { getDashboardCopy } from "@/server/dashboard-locale";

export const dynamic = "force-dynamic";

export default async function Home() {
  const copy = await getDashboardCopy();
  const scenario = loadDashboardScenario();

  return (
    <DashboardShell
      title={copy.t("Enterprise AI Overview")}
      description={copy.t("AI usage, costs and impact across NuTeX")}
      asOf={scenario?.asOf}
      copy={copy}
    >
      {scenario ? <EnterpriseDashboard scenario={scenario} copy={copy} /> : <DashboardUnavailable copy={copy} />}
    </DashboardShell>
  );
}
