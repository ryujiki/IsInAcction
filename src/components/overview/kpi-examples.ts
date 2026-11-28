const eligiblePeople = 200;
const activePeople = 132;
const adoptionRate = Math.round(activePeople / eligiblePeople * 100);

export const adoptionExample = {
  eligiblePeople,
  peopleWithAccess: 160,
  activePeople,
  rate: adoptionRate,
  change: 6,
  dataDate: "15. Oktober 2024",
  trend: [
    { month: "Mai", rate: 43 },
    { month: "Juni", rate: 48 },
    { month: "Juli", rate: 52 },
    { month: "August", rate: 57 },
    { month: "September", rate: 61 },
    { month: "Oktober", rate: adoptionRate },
  ],
} as const;

const integratedProcesses = 16;
const definedProcesses = 39;

export const integrationExample = {
  integratedProcesses,
  definedProcesses,
  rate: Math.round(integratedProcesses / definedProcesses * 100),
  change: 5,
  projects: [
    { stage: "geplant", count: 3 },
    { stage: "Pilot", count: 4 },
    { stage: "live", count: 2 },
    { stage: "gestoppt", count: 1 },
  ],
  timeSavings: 12,
} as const;
