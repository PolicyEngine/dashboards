import { DashboardShell } from "@policyengine/dashboard-shell";
import "@policyengine/dashboard-shell/globals.css";

export const metadata = {
  title: "Employer NICs exemption for young workers (18-24) | PolicyEngine",
  description:
    "Interactive dashboard estimating the fiscal cost and employment effects of extending the employer NICs zero rate to all employees aged 18 to 24, using PolicyEngine UK microsimulation.",
};

export default function RootLayout({ children }) {
  // The copyright line is dark on dark here, as on the published page. Dropping
  // yearClassName makes it light, as in the other dashboards.
  return (
    <DashboardShell stickyHeader yearClassName="text-white/70">
      {children}
    </DashboardShell>
  );
}
