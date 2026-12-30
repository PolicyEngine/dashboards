import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

const basePath = '__ZONE__';

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  return {
    output: 'export',
    basePath,
    // policyengine.org passes files on by this prefix, so that they don't mix with its own
    assetPrefix: phase === PHASE_DEVELOPMENT_SERVER ? undefined : '/_zones/__NAME__',
    trailingSlash: true,
    images: { unoptimized: true },
    // For files in public/: fetch(`${process.env.NEXT_PUBLIC_BASE_PATH}/data/results.json`)
    env: { NEXT_PUBLIC_BASE_PATH: basePath },
  };
}
