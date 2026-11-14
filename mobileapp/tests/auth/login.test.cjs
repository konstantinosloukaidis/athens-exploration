const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');
const LoginScreen = loadModule(path.join(root, 'src/features/auth/LoginScreen.tsx'), {
  'react-native': {
    SafeAreaView: 'SafeAreaView',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    ScrollView: 'ScrollView',
    Image: 'Image',
    Text: 'Text',
    TextInput: 'TextInput',
    Pressable: 'Pressable',
    View: 'View',
    Platform: { OS: 'ios' },
    StyleSheet: { create: (styles) => styles },
  },
  'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
  'react-i18next': { useTranslation: () => ({ t: (key) => `translated:${key}` }) },
}).default;

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}

function render(overrides = {}) {
  return LoginScreen({
    email: '', password: '', pending: false,
    onEmailChange() {}, onPasswordChange() {}, onSubmit() {},
    ...overrides,
  });
}

test('login preserves controlled password and masks it', () => {
  const screen = render({ password: ' test-only-value ' });
  const password = nodes(screen).find(
    (node) => node.type.name === 'InputField' && node.props.secureTextEntry,
  );
  assert.equal(password.props.value, ' test-only-value ');
  assert.equal(password.props.autoCapitalize, 'none');
});

test('email input uses email keyboard and autofill hints', () => {
  const screen = render({ email: 'explorer@example.test' });
  const email = nodes(screen).find((node) => node.type.name === 'InputField' && node.props.keyboardType === 'email-address');
  assert.equal(email.props.value, 'explorer@example.test');
  assert.equal(email.props.autoComplete, 'email');
  assert.equal(email.props.autoCapitalize, 'none');
  assert.equal(email.props.autoCorrect, false);
});

test('login disables empty or pending submission', () => {
  for (const props of [{}, { email: 'explorer@example.test' }, { password: 'secret' }, { email: 'explorer@example.test', password: 'secret', pending: true }]) {
    const submit = nodes(render(props)).find((node) => node.type.name === 'Button');
    assert.equal(submit.props.disabled, true);
  }
  const submit = nodes(render({ email: 'explorer@example.test', password: 'secret' })).find((node) => node.type.name === 'Button');
  assert.equal(submit.props.disabled, false);
});

test('password submit invokes the submit callback', () => {
  let submissions = 0;
  const screen = render({ onSubmit: () => submissions++ });
  const password = nodes(screen).find((node) => node.type.name === 'InputField' && node.props.secureTextEntry);
  assert.equal(password.props.returnKeyType, 'go');
  password.props.onSubmitEditing();
  assert.equal(submissions, 1);
});

test('login renders translated, announced errors', () => {
  const screen = render({ error: 'translated:auth.invalidCredentials' });
  const notice = nodes(screen).find((node) => node.type.name === 'Notice');
  assert.equal(notice.props.description, 'translated:auth.invalidCredentials');
  assert.ok(nodes(screen).some((node) => node.props.accessibilityLiveRegion === 'polite'));
});
