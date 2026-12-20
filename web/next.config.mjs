import { fileURLToPath } from 'node:url';
const config = {
  transpilePackages: ['@civictrace/contracts'],
  turbopack: { root: fileURLToPath(new URL('../', import.meta.url)) },
};
export default config;
