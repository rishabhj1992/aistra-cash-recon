// Navigation model. Two groups: Run (used every day, gets the most care) and
// Setup (used now and then). The order on screen puts the daily work first.

export const RUN = [
  { route: "/run/upload", label: "Upload & start", icon: "Upload" },
  { route: "/run/summary", label: "Batch summary", icon: "LayoutDashboard" },
  { route: "/run/worklist", label: "Match worklist", icon: "ListChecks" },
  { route: "/run/deductions", label: "Deductions & disputes", icon: "Scissors" },
  { route: "/run/unidentified", label: "Unidentified cash", icon: "HelpCircle" },
  { route: "/run/posting", label: "Posting & audit", icon: "FileCheck" },
];

export const SETUP = [
  { route: "/setup/builder", label: "Reconciliation builder", icon: "Wand2" },
  { route: "/setup/master", label: "Master data & rules", icon: "Database" },
];
