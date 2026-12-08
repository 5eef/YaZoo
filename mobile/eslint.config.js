const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expo,
  { ignores: ['android/**', 'ios/**', '.expo/**', 'dist/**'] },
  {
    files: ['tests/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
]);
