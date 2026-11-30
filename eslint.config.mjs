import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'mobile-android-kotlin/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
