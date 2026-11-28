import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DashboardUnavailable } from "@/components/dashboard/dashboard-cards";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DepartmentDashboard } from "@/components/dashboard/department-dashboard";
import { departmentCatalog } from "@/lib/dashboard";
import { loadDashboardScenario } from "@/server/dashboard";
import { getDashboardCopy } from "@/server/dashboard-locale";

export const dynamic = "force-dynamic";

type DepartmentPageProps = { params: Promise<{ department: string }> };

export async function generateMetadata({ params }: DepartmentPageProps): Promise<Metadata> {
  const [{ department: slug }, copy] = await Promise.all([params, getDashboardCopy()]);
  const department = departmentCatalog.find((entry) => entry.slug === slug);
  return department ? { title: copy.t("{department} – AI Detail View", { department: copy.t(department.name) }) } : {};
}

export default async function DepartmentPage({ params }: DepartmentPageProps) {
  const [{ department: slug }, copy] = await Promise.all([params, getDashboardCopy()]);
  const department = departmentCatalog.find((entry) => entry.slug === slug);
  if (!department) notFound();

  const scenario = loadDashboardScenario();
  const team = scenario?.teams.find((entry) => entry.department.id === department.id);
  return (
    <DashboardShell
      department={department}
      employees={team?.people.employees}
      asOf={scenario?.asOf}
      copy={copy}
      title={copy.t("{department} – AI Detail View", { department: copy.t(department.name) })}
      description={copy.t("AI usage, costs and impact in this department")}
    >
      {scenario && team ? <DepartmentDashboard team={team} scenario={scenario} copy={copy} /> : <DashboardUnavailable copy={copy} />}
    </DashboardShell>
  );
}
