// Configuracao minima do ESLint (flat config, ESLint 9+).
// Regras de estilo nao sao enforcement aqui; o objetivo e apenas
// deixar "npm run lint" funcional para detectar problemas reais.
module.exports = [
    {
        ignores: ['node_modules/**', 'lib/session_data/**'],
    },
    // Frontend do painel (browser globals)
    {
        files: ['lib/dashboard-public/**/*.js'],
        languageOptions: {
            ecmaVersion: 2023,
            sourceType: 'script',
            globals: {
                window: 'readonly',
                document: 'readonly',
                localStorage: 'readonly',
                navigator: 'readonly',
                location: 'readonly',
                fetch: 'readonly',
                alert: 'readonly',
                confirm: 'readonly',
                Chart: 'readonly',
                bootstrap: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
                setInterval: 'readonly',
                clearInterval: 'readonly',
                console: 'readonly',
            },
        },
    },
    {
        languageOptions: {
            ecmaVersion: 2023,
            sourceType: 'commonjs',
            globals: {
                require: 'readonly',
                module: 'writable',
                exports: 'writable',
                process: 'readonly',
                console: 'readonly',
                Buffer: 'readonly',
                setTimeout: 'readonly',
                clearTimeout: 'readonly',
                setInterval: 'readonly',
                clearInterval: 'readonly',
                __dirname: 'readonly',
                URL: 'readonly',
                URLSearchParams: 'readonly',
                TextEncoder: 'readonly',
                TextDecoder: 'readonly',
            },
        },
        rules: {
            'no-undef': 'error',
            'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
        },
    },
];
