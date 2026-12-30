import Script from "next/script";
import Footer from "./Footer";
import Header from "./Header";

// policyengine.org's GA4 property. The dashboards are served under
// policyengine.org/uk/... through a rewrite, where the main site's own tag
// does not reach.
const GA_ID = "G-2YHG89FY0N";

/**
 * The page around a dashboard: header, footer and analytics.
 *
 * - `stickyHeader`: the site header stays at the top while scrolling.
 * - `acknowledgement`: a funder's line for the footer.
 * - `yearClassName`: the colour of the copyright line.
 */
export default function DashboardShell({
  children,
  stickyHeader = false,
  acknowledgement = null,
  yearClassName = "text-white opacity-70",
}) {
  return (
    <html lang="en">
      <body>
        <Header sticky={stickyHeader} />
        {children}
        <Footer acknowledgement={acknowledgement} yearClassName={yearClassName} />
        {process.env.NODE_ENV === "production" && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
