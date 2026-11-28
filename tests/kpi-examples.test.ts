import { expect, test } from "vitest";
import { adoptionExample, integrationExample } from "@/components/overview/kpi-examples";

test("uses eligible people as the base for the 66 percent adoption rate", () => {
  expect(adoptionExample).toMatchObject({ eligiblePeople: 200, peopleWithAccess: 160, activePeople: 132, rate: 66, change: 6 });
  expect(adoptionExample.trend.map(({ rate }) => rate)).toEqual([43, 48, 52, 57, 61, 66]);
});

test("rounds the share of integrated processes to the displayed 41 percent", () => {
  expect(integrationExample).toMatchObject({ definedProcesses: 39, integratedProcesses: 16, rate: 41, change: 5 });
});
