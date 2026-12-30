import { DashboardShell, NuffieldAcknowledgement } from "@policyengine/dashboard-shell";
import "@policyengine/dashboard-shell/globals.css";

export const metadata = {
  title: "Electricity VAT cut (5% to 0%) | PolicyEngine",
  description:
    "Interactive dashboard estimating the fiscal cost and distributional impact of the temporary VAT cut on domestic electricity (October 2026 to March 2027), using PolicyEngine UK microsimulation.",
};

export default function RootLayout({ children }) {
  return (
    <DashboardShell stickyHeader acknowledgement={<NuffieldAcknowledgement />}>
      {children}
    </DashboardShell>
  );
}
