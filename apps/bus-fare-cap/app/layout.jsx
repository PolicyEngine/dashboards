import { DashboardShell, NuffieldAcknowledgement } from "@policyengine/dashboard-shell";
import "@policyengine/dashboard-shell/globals.css";

export const metadata = {
  title: "£2 bus fare cap analysis | PolicyEngine",
  description:
    "Source-backed analysis of the announced £2 bus fare cap for participating services in England outside London in 2027.",
};

export default function RootLayout({ children }) {
  return <DashboardShell acknowledgement={<NuffieldAcknowledgement />}>{children}</DashboardShell>;
}
