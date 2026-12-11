import {siteBasePath} from './src/lib/paths';
import type { NextConfig } from 'next';
import path from 'node:path';
const config: NextConfig = {
  output: 'standalone',
  basePath: siteBasePath,
  outputFileTracingRoot: path.join(process.cwd(), '..'),
  poweredByHeader: false,
  async rewrites() { return [{ source: '/api/:path*', destination: (process.env.API_INTERNAL_URL || 'http://127.0.0.1:4000') + '/api/:path*' }]; },
  async headers() { return [{ source: '/documents/:file', headers: [{ key: 'Content-Disposition', value: 'attachment' }, {key:'X-Content-Type-Options',value:'nosniff'}] }]; },
};
export default config;
