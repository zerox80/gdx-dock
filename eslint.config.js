// SPDX-License-Identifier: MIT
import js from '@eslint/js';

// Every finding is a warning for now, so linting reports problems without
// failing a build. Only a file ESLint cannot parse makes it exit with an error.
const warnings = Object.fromEntries(Object.keys(js.configs.recommended.rules).map(name => [name, 'warn']));

export default [
    {ignores: ['node_modules/', 'dist/', 'artifacts/', 'locale/']},
    {
        files: ['**/*.js'],
        linterOptions: {reportUnusedDisableDirectives: 'warn'},
        languageOptions: {
            // GJS and GNOME Shell globals; the unit tests run in Node and use URL.
            globals: {ARGV: 'readonly', TextDecoder: 'readonly', TextEncoder: 'readonly', URL: 'readonly',
                console: 'readonly', global: 'readonly', print: 'readonly'},
        },
        rules: {
            ...warnings,
            // Signal handlers name the arguments they skip with a leading underscore.
            'no-unused-vars': ['warn', {argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_'}],
        },
    },
];
