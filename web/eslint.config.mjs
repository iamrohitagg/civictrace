import config from 'eslint-config-next/core-web-vitals';
const rules = [...config, { ignores: ['.next/**', 'next-env.d.ts'] }];
export default rules;
