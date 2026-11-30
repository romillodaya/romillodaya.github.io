import type { NextConfig } from 'next';

const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';
const isStaticExport = isGitHubPages || process.env.NEXT_STATIC_EXPORT === 'true';
const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '';
const isUserSite = repositoryName.endsWith('.github.io');
const basePath = isGitHubPages && repositoryName && !isUserSite ? `/${repositoryName}` : '';

const nextConfig: NextConfig = isStaticExport
  ? {
      output: 'export',
      trailingSlash: true,
      images: { unoptimized: true },
      basePath,
      assetPrefix: basePath,
    }
  : {};

nextConfig.env = { ...nextConfig.env, NEXT_PUBLIC_BASE_PATH: basePath };

export default nextConfig;
