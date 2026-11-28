import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getDashboardCopy } from "@/server/dashboard-locale";
import "@fontsource-variable/inter";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDashboardCopy();
  return {
    title: { default: t("Enterprise AI Overview") + " | NuTeX", template: "%s | NuTeX" },
    description: t("Generative AI usage, skills, satisfaction and impact across NuTeX."),
    icons: "/nutex-mark.svg",
  };
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const { locale } = await getDashboardCopy();
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
