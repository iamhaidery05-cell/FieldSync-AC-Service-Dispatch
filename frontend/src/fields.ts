export const labels: Record<string, string> = {
  users: "Staff",
  customers: "Customers",
  sites: "Sites",
  jobs: "Jobs",
  schedule: "Schedule",
  dashboard: "Dashboard",
  tracking: "Live map",
  today: "My visits",
};
export const singular: Record<string, string> = {
  users: "staff member",
  customers: "customer",
  sites: "site",
  jobs: "job",
  assign: "technician",
  fail: "visit",
};
export const statuses = [
  "Created",
  "Assigned",
  "Started",
  "Completed",
  "Failed",
];
export const icons: Record<string, string> = {
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  jobs: "M4 6h16v15H4z M8 6V3h8v3 M8 12h8 M8 16h5",
  schedule: "M3 5h18v16H3z M7 3v5 M17 3v5 M3 11h18 M7 15h3 M14 15h3",
  tracking: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15",
  users:
    "M3 21v-3a5 5 0 0112 0v3 M9 3a4 4 0 100 8 4 4 0 000-8 M16 4a4 4 0 010 7 M18 14q4 1 3 7",
  customers:
    "M4 4h16v16H4z M2 8h4 M2 16h4 M13 7a2 2 0 100 4 2 2 0 000-4 M9 17q4-7 8 0",
  sites: "M12 22S4 14 4 9a8 8 0 1116 0q0 5-8 13 M12 6a3 3 0 100 6 3 3 0 000-6",
  today: "M3 12l6 6L21 5",
};
export type Field = {
  key: string;
  label: string;
  type?: string;
  options?: string[];
  max?: number;
};
export const fields: Record<string, Field[]> = {
  users: [
    { key: "name", label: "Full name" },
    { key: "login", label: "Login" },
    { key: "password", label: "Password", type: "password", max: 128 },
    {
      key: "role",
      label: "Role",
      options: ["Administrator", "Planner", "Field Staff"],
    },
    { key: "active", label: "Active account", type: "checkbox" },
  ],
  customers: [
    { key: "name", label: "Customer name" },
    { key: "contact", label: "Contact number" },
  ],
  sites: [
    { key: "customerId", label: "Customer", type: "customers" },
    { key: "address", label: "Site address", max: 200 },
    { key: "lat", label: "Latitude", type: "number" },
    { key: "lng", label: "Longitude", type: "number" },
  ],
  jobs: [
    { key: "title", label: "Job title", max: 120 },
    { key: "description", label: "Work instructions", type: "area", max: 3000 },
    { key: "siteId", label: "Site", type: "sites" },
    { key: "workDate", label: "Visit date", type: "date" },
    { key: "startTime", label: "Start", type: "time" },
    { key: "endTime", label: "End", type: "time" },
    { key: "priority", label: "Priority", options: ["Low", "Normal", "High"] },
  ],
  revisit: [
    {key:"staffId",label:"Technician",type:"users"},
    {key:"workDate",label:"Revisit date",type:"date"},
    {key:"startTime",label:"Start",type:"time"},
    {key:"endTime",label:"End",type:"time"}
  ],
  assign: [{ key: "staffId", label: "Technician", type: "users" }],
  fail: [{ key: "reason", label: "What went wrong?", type: "area", max: 500 }],
};
export function today() {
  return new Date(Date.now() + 18000000).toISOString().slice(0, 10);
}
export function offset(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
