/**
 * Next.js settings for a dashboard served at policyengine.org<basePath>.
 *
 * Next.js adds the base path to links, imported files and /_next by itself.
 * fetch() calls and plain <img src> need NEXT_PUBLIC_BASE_PATH in front.
 *
 * @param {string} basePath for example "/uk/bus-fare-cap"
 * @param {import('next').NextConfig} more settings of this dashboard only
 * @returns {import('next').NextConfig}
 */
module.exports = (basePath, more = {}) => ({
  reactStrictMode: true,
  transpilePackages: ["@policyengine/dashboard-shell", "@policyengine/design-system"],
  basePath,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...more,
});
