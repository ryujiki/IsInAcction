import { cookies } from "next/headers";
import { cache } from "react";
import { dashboardCopy, dashboardLocaleCookie } from "@/lib/dashboard-copy";

export const getDashboardCopy = cache(async () => {
  const language = (await cookies()).get(dashboardLocaleCookie)?.value;
  return dashboardCopy(language === "de" ? "de" : "en");
});
