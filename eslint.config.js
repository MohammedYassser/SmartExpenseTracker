const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  globalIgnores(['dist/*', '.expo/*']),
  expoConfig,
  { rules: { 'react-hooks/refs': 'warn', 'react-hooks/set-state-in-effect': 'warn' } },
]);
