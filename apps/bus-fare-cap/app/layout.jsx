import { DashboardShell } from "@policyengine/dashboard-shell";
import "@policyengine/dashboard-shell/globals.css";

export const metadata = {
  title: "£2 bus fare cap analysis | PolicyEngine",
  description:
    "Source-backed analysis of the announced £2 bus fare cap for participating services in England outside London in 2027.",
};

// The Nuffield Foundation's shorter acknowledgement, word for word (Guide for
// grant-holders, July 2025, section 3.4).
const acknowledgement = (
  <p className="m-0 max-w-3xl text-[13px] text-white">
    This project has been funded by the Nuffield Foundation, but the views expressed are those of
    the authors and not necessarily the Foundation. Visit{" "}
    <a href="https://www.nuffieldfoundation.org/" className="text-white underline">
      nuffieldfoundation.org
    </a>
  </p>
);

export default function RootLayout({ children }) {
  return <DashboardShell acknowledgement={acknowledgement}>{children}</DashboardShell>;
}
