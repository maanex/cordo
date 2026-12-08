import { defineConfig } from 'eslint/config'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import importPlugin from 'eslint-plugin-import'
import parser from '@typescript-eslint/parser'
import stylistic from '@stylistic/eslint-plugin'


export default defineConfig([
  {
    ignores: [ 'node_modules/**', 'docs/**' ]
  },
  {
    files: [ '**/*.ts' ],
    languageOptions: {
      parser
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      'import': importPlugin,
      '@stylistic': stylistic
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [ 'warn', {
        args: 'all',
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        caughtErrorsIgnorePattern: '^_'
      } ],
      '@typescript-eslint/no-namespace': 'off',
      '@typescript-eslint/consistent-type-imports': 'error',

      'import/order': 'error',
      'import/first': 'error',
      'import/no-mutable-exports': 'error',
      'import/no-unresolved': 'off',
      '@stylistic/arrow-parens': [ 'error', 'as-needed', { requireForBlockBody: true } ],
      '@stylistic/generator-star-spacing': 'off',
      'no-debugger': 'error',
      'no-console': 'warn',
      'prefer-const': [ 'error', {
        destructuring: 'any',
        ignoreReadBeforeAssign: false
      } ],
      'no-lonely-if': 'error',
      'require-await': 'error',
      'dot-notation': 'error',
      'no-var': 'error',
      'object-shorthand': 'error',
      'no-useless-rename': 'error',
      'no-unused-vars': 'off',

      '@stylistic/no-multiple-empty-lines': [ 'warn', { max: 2, maxEOF: 1 } ],
      '@stylistic/padded-blocks': [ 'error', { blocks: 'never', classes: 'always', switches: 'never' } ],
      '@stylistic/array-bracket-spacing': [ 'error', 'always', { arraysInArrays: false } ],
      '@stylistic/space-before-function-paren': [ 'warn', { anonymous: 'always', named: 'never', asyncArrow: 'always' } ],
      'curly': [ 'warn', 'multi-or-nest', 'consistent' ],
      '@stylistic/brace-style': [ 'error', '1tbs', { allowSingleLine: true } ],
      '@stylistic/object-curly-newline': [ 'warn', { consistent: true } ],
      '@stylistic/object-property-newline': [ 'warn', { allowAllPropertiesOnSameLine: true } ],
      'no-else-return': 'warn',
      'max-depth': [ 'warn', 4 ],
      '@stylistic/operator-linebreak': [ 'warn', 'before' ],
      '@stylistic/spaced-comment': [ 'error', 'always', {
        line: {
          markers: [ '#region', '#endregion', 'region', 'endregion' ]
        }
      } ],
      '@stylistic/semi': [ 'error', 'never' ],
      '@stylistic/eol-last': [ 'error', 'always' ],
      // core 'indent' silently skips blocks containing TS nodes (e.g. `x!`), so use the TS-aware one
      '@stylistic/indent': [ 'error', 2, { SwitchCase: 1 } ],
      '@stylistic/quotes': [ 'error', 'single' ],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/object-curly-spacing': [ 'error', 'always' ]
    }
  },
  {
    // tests capture and silence console output on purpose
    files: [ 'test/**/*.ts' ],
    rules: {
      'no-console': 'off'
    }
  }
])
