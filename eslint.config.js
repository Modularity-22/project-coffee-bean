import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['node_modules', 'dist', 'apps/mobile', '.cache', '.claude'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
);
