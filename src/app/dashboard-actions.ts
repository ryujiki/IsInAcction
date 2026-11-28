"use server";

import { cookies } from "next/headers";
import { dashboardLocaleCookie } from "@/lib/dashboard-copy";

export async function changeDashboardLanguage(form: FormData) {
  const locale = form.get("locale");
  if (locale !== "de" && locale !== "en") return;
  (await cookies()).set(dashboardLocaleCookie, locale, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
}
