import firebaseSecurityRules from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*'],
  },
  firebaseSecurityRules.configs['flat/recommended'],
];
