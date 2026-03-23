import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      'eslint.config.js',
      'src/**/*.js',
      'src/**/*.d.ts',
      'src/**/*.js.map',
      'tests/**/*.js',
      'tests/**/*.d.ts',
      'tests/**/*.js.map',
      'vitest.config.js',
      'vitest.config.d.ts',
      'vitest.config.js.map'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-floating-promises': 'error'
    }
  },
  eslintConfigPrettier
);
