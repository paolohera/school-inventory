import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: '6mb' } }, // uploaded spreadsheets
}

export default nextConfig