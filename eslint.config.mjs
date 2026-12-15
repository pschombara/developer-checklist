import globals from 'globals'
import jsLint from '@eslint/js'
import tsLint from 'typescript-eslint'
import vueLint from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import stylistic from '@stylistic/eslint-plugin'

export default tsLint.config(
    {ignores: ['dist/**', 'node_modules/**']},
    jsLint.configs.recommended,
    ...tsLint.configs.recommended,
    ...vueLint.configs['flat/essential'],
    {
        files: ['**/*.vue'],
        languageOptions: {
            parser: vueParser,
            parserOptions: {
                parser: tsLint.parser,
                sourceType: 'module',
                extraFileExtensions: ['.vue']
            }
        }
    },
    {
        languageOptions: {
            globals: {...globals.browser, ...globals.node, chrome: 'readonly'}
        }
    },
    stylistic.configs.customize({
        indent: 4,
        quotes: 'single',
        semi: false,
        arrowParens: false
    }),
    {
        // Match the existing code style: `{foo}` without spaces and trailing commas where already present.
        rules: {
            '@stylistic/list-style': 'off',
            '@stylistic/comma-dangle': 'off',
            '@stylistic/arrow-parens': 'off',
            '@typescript-eslint/no-explicit-any': 'off',
            '@stylistic/brace-style': 'off',
            '@stylistic/member-delimiter-style': 'off',
            'vue/valid-v-slot': ['error', {allowModifiers: true}]
        }
    }
)
