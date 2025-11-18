import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettierConfig from 'eslint-config-prettier';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  // Custom rules for code quality
  {
    rules: {
      // TypeScript rules
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'warn',
      '@typescript-eslint/no-non-null-asserted-optional-chain': 'warn',

      // React rules (React 19 compatible)
      'react/react-in-jsx-scope': 'off', // Not needed in React 19
      'react/prop-types': 'off', // Using TypeScript
      'react-hooks/set-state-in-effect': 'warn', // Allow setState in effects for mounting patterns
      'react/no-unescaped-entities': 'warn', // Warn about unescaped quotes/apostrophes in JSX

      // General code quality
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'prefer-const': 'warn',
      'no-var': 'error',

      // UI component imports - enforce using @/shared/ui wrappers
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@mantine/core',
              message:
                'Import Mantine components via "@/shared/ui" wrappers. Exception: Grid, Center, Flex for inline layouts.',
              allowTypeImports: true,
            },
          ],
          patterns: [
            {
              group: ['@mantine/core/*'],
              message: 'Import Mantine components via "@/shared/ui" wrappers.',
            },
          ],
        },
      ],
    },
  },

  // Allow @mantine/core in shared/ui wrapper files and DatePicker usage
  {
    files: ['shared/ui/**/*.{ts,tsx}', '**/date-range-picker.tsx', '**/BannerSelector.tsx'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },

  // Allow require() in config files
  {
    files: ['*.config.js', '*.config.mjs'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // Allow mounting state patterns in specific components
  {
    files: ['**/MantineProviderWrapper.tsx', '**/ThemeToggle.tsx'],
    rules: {
      'react-hooks/set-state-in-effect': 'off', // These components use mounting pattern for hydration safety
    },
  },

  // Prettier must be last to override formatting rules
  prettierConfig,

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    // Additional ignores:
    'node_modules/**',
    '*.tsbuildinfo',
    'migrations/**',
    'public/**',
  ]),
]);

export default eslintConfig;
