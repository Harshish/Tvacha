const { defineConfig, globalIgnores } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');

// Layer boundaries: each layer under src/ may only import the layers it builds on.
// README.md "Code structure" lists the layers, what each owns and what it may use.
const appLayers = [
  'brand',
  'content',
  'domain',
  'features',
  'motion',
  'navigation',
  'services',
  'shell',
  'sound',
  'state',
  'theme',
  'ui',
];
const forbid = (files, layers, message, extra = []) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [{ group: [...layers.flatMap(l => [`@/${l}`, `@/${l}/**`]), ...extra], message }],
      },
    ],
  },
});
const except = (...allowed) => appLayers.filter(layer => !allowed.includes(layer));

module.exports = defineConfig([
  globalIgnores(['android/*', 'ios/*', '.expo/*', 'dist/*', 'coverage/*']),
  expoConfig,
  {
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'import/no-cycle': 'error',
      'import/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
          pathGroups: [{ pattern: '@/**', group: 'internal' }],
          pathGroupsExcludedImportTypes: ['builtin'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
      ],
      // TypeScript already checks namespace members, and this rule can't follow re-exports.
      'import/namespace': 'off',
    },
  },
  {
    // Jest module factories and fixtures load with `require`.
    files: ['test/**'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  forbid(
    ['src/domain/**'],
    appLayers,
    'domain/ is pure TypeScript: no React, React Native, Expo or other app layers.',
    ['react', 'react-native', 'react-native-*', 'expo', 'expo-*', '@react-native-async-storage/*'],
  ),
  forbid(['src/services/**'], except('domain'), 'services/ implements domain ports only.'),
  forbid(['src/content/**'], except('domain'), 'content/ is reviewed data only.'),
  forbid(['src/motion/**'], except('theme'), 'motion/ is presentation-only helpers.'),
  forbid(['src/theme/**'], except('services'), 'theme/ must not depend on UI or features.'),
  forbid(
    ['src/ui/**'],
    except('theme', 'motion'),
    'ui/ is the design system: it knows nothing of the planner.',
  ),
  forbid(['src/brand/**'], except('theme', 'motion', 'ui'), 'brand/ is the logo and splash only.'),
  forbid(['src/sound/**'], except('services'), 'sound/ is a feedback service.'),
  forbid(
    ['src/state/**'],
    ['features', 'navigation', 'shell', 'brand'],
    'state/ must not depend on screens.',
  ),
  forbid(['src/navigation/**'], ['features', 'shell'], 'navigation/ must not depend on screens.'),
  forbid(['src/features/**'], ['shell'], 'features/ are composed by shell/, not the reverse.'),
  // Keep last: turns off rules that conflict with Prettier's formatting.
  prettierConfig,
]);
