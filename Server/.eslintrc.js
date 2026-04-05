module.exports = {
  env: {
    node: true,
    es2021: true,
  },
  extends: 'eslint:recommended',
  parserOptions: {
    ecmaVersion: 12,
  },
  rules: {
    // Suppress false positive warnings
    'no-unused-vars': 'warn',
  },
  overrides: [
    {
      files: ['*.js'],
      rules: {
        // Allow require() statements (standard Node.js)
        'global-require': 'off',
      },
    },
  ],
};
