import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    output: 'export',
    basePath: '__ZONE__',
    // policyengine.org passes files on by this prefix, so that they don't mix with its own
    assetPrefix: isDev ? undefined : '/_zones/__NAME__',
    trailingSlash: true,
    images: { unoptimized: true },
    // For files in public/: fetch(`${process.env.NEXT_PUBLIC_BASE_PATH}/data/results.json`)
    env: { NEXT_PUBLIC_BASE_PATH: '__ZONE__' },
  };
}
