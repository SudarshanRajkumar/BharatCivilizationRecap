// Set NEXT_PUBLIC_BASE_PATH when the site is served from a folder, as on GitHub Pages.
export default {
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
  output: 'export',
  devIndicators: false,
  images: { unoptimized: true },
  experimental: { cpus: 2 },
  allowedDevOrigins: ['*.chatgpt.com', '*.chatgpt-team.site'],
}
