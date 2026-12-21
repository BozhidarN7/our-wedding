import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: { position: 'bottom-right' },
  outputFileTracingIncludes: {
    '/our-story/runtime/*': [
      './build/our-story-runtime/story.js',
      './build/our-story-runtime/story.css',
    ],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
};

export default nextConfig;
