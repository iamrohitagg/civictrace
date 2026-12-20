import { fileURLToPath } from 'node:url';
const config = {
  async rewrites() {
    // Expo Router handles browser navigation and direct links to case screens.
    const screens = [
      '/',
      '/sign-in',
      '/explore',
      '/report',
      '/activity',
      '/profile',
      '/issue/:id',
      '/case/:id/:action',
    ];
    return [
      ...screens.map((source) => ({
        source,
        destination: '/expo-site/index.html',
      })),
      ...['_expo', 'assets'].map((folder) => ({
        source: '/' + folder + '/:path*',
        destination: '/expo-site/' + folder + '/:path*',
      })),
    ];
  },
  transpilePackages: ['@civictrace/contracts'],
  turbopack: { root: fileURLToPath(new URL('../', import.meta.url)) },
};
export default config;
