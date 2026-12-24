import config from 'eslint-config-next/core-web-vitals';
const rules = [...config, { ignores: ['.next/**', '.wrangler/**', 'public/expo-site/**', 'next-env.d.ts'] }];
export default rules;
