const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

class ApiError extends Error {
  constructor(status) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}

function nativeMocks(platform = 'ios') {
  return {
    AccessibilityInfo: { setAccessibilityFocus() {} },
    ActivityIndicator: 'ActivityIndicator',
    Image: 'Image',
    Modal: 'Modal',
    Platform: { OS: platform },
    Pressable: 'Pressable',
    Text: 'Text',
    View: 'View',
    findNodeHandle: () => 1,
    requestAnimationFrame: (callback) => callback(),
    useWindowDimensions: () => ({ width: 390 }),
    StyleSheet: { create: (styles) => styles },
  };
}

function loadProfileMenu(platform = 'ios', useEffect = () => {}) {
  return loadModule(path.join(root, 'src/components/ProfileMenu.tsx'), {
    react: { ...React, useEffect },
    'react-native': nativeMocks(platform),
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
  }).default;
}

function loadChrome({ account = { id: 'account-id', email: 'explorer@example.test', username: null }, signOut = async () => {} } = {}) {
  const state = { account, status: account ? 'authenticated' : 'anonymous' };
  const useAuthStore = (select) => select ? select(state) : state;
  useAuthStore.getState = () => state;
  const values = [];
  const refs = [];
  let stateIndex = 0;
  let refIndex = 0;
  const Chrome = loadModule(path.join(root, 'src/components/AppChrome.tsx'), {
    react: {
      ...React,
      useEffect() {},
      useMemo: (factory) => factory(),
      useRef(initial) {
        const index = refIndex++;
        if (index === refs.length) refs.push({ current: initial });
        return refs[index];
      },
      useState(initial) {
        const index = stateIndex++;
        if (index === values.length) values.push(initial);
        return [values[index], (value) => {
          values[index] = typeof value === 'function' ? value(values[index]) : value;
        }];
      },
    },
    'react-native': nativeMocks(),
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
    'expo-router': { useRouter: () => ({ navigate() {} }) },
    '../features/auth/session': { signOut },
    '../stores/authStore': { useAuthStore },
    '../api/client': { ApiError },
  }).default;
  const render = () => {
    stateIndex = 0;
    refIndex = 0;
    return Chrome({ activeTab: 'explore', children: 'Page content' });
  };
  const menuProps = () => nodes(render()).find((node) => node.type.name === 'ProfileMenu').props;
  const openMenu = () => {
    const avatar = nodes(render()).find((node) => node.props.accessibilityLabel === 'header.profileAlt');
    avatar.props.onPress();
  };
  return { menuProps, openMenu, render, state };
}

test('profile menu invokes logout and exposes the real email', () => {
  const ProfileMenu = loadProfileMenu();
  let calls = 0;
  const tree = ProfileMenu({
    visible: true, email: 'explorer@example.test', pending: false,
    onDismiss() {}, onLogout: () => calls++,
  });
  const action = nodes(tree).find(
    (node) => node.type.name === 'Button' && node.props.label === 'auth.logout',
  );
  action.props.onPress();
  assert.equal(calls, 1);
  assert.ok(nodes(tree).some(
    (node) => node.type === 'Text' && node.props.children === 'explorer@example.test',
  ));
});

test('profile menu disables logout and labels the pending action', () => {
  const tree = loadProfileMenu()({
    visible: true, email: 'explorer@example.test', pending: true,
    onDismiss() {}, onLogout() {},
  });
  const action = nodes(tree).find((node) => node.type.name === 'Button');
  assert.equal(action.props.disabled, true);
  assert.equal(action.props.label, 'auth.loggingOut');
});

test('profile menu dismisses from its backdrop and native back callback', () => {
  let dismissed = 0;
  const tree = loadProfileMenu()({
    visible: true, email: 'explorer@example.test', pending: false,
    onDismiss: () => dismissed++, onLogout() {},
  });
  const modal = nodes(tree).find((node) => node.type === 'Modal');
  const backdrop = nodes(tree).find((node) => node.props.accessibilityLabel === 'auth.closeProfile');
  backdrop.props.onPress();
  modal.props.onRequestClose();
  assert.equal(dismissed, 2);
});

test('profile menu dismisses on web Escape', () => {
  let escape;
  const originalAdd = globalThis.addEventListener;
  const originalRemove = globalThis.removeEventListener;
  globalThis.addEventListener = (name, listener) => {
    if (name === 'keydown') escape = listener;
  };
  globalThis.removeEventListener = () => {};
  try {
    let dismissed = 0;
    loadProfileMenu('web', (effect) => effect())({
      visible: true, email: 'explorer@example.test', pending: false,
      onDismiss: () => dismissed++, onLogout() {},
    });
    escape({ key: 'Escape' });
    assert.equal(dismissed, 1);
  } finally {
    if (originalAdd) globalThis.addEventListener = originalAdd;
    else delete globalThis.addEventListener;
    if (originalRemove) globalThis.removeEventListener = originalRemove;
    else delete globalThis.removeEventListener;
  }
});

test('profile menu shows a retryable translated logout failure', () => {
  const tree = loadProfileMenu()({
    visible: true, email: 'explorer@example.test', pending: false,
    error: 'auth.logoutFailed', onDismiss() {}, onLogout() {},
  });
  assert.ok(nodes(tree).some(
    (node) => node.type.name === 'Notice' && node.props.title === 'auth.logoutFailed'
      && node.props.description === 'auth.logoutRetry',
  ));
});

test('avatar is a keyboard-focusable toggle with expanded state', () => {
  const chrome = loadChrome();
  let avatar = nodes(chrome.render()).find((node) => node.props.accessibilityLabel === 'header.profileAlt');
  assert.equal(avatar.props.accessibilityRole, 'button');
  assert.equal(avatar.props.accessibilityState.expanded, false);
  avatar.props.onFocus();
  avatar.props.onPress();
  avatar = nodes(chrome.render()).find((node) => node.props.accessibilityLabel === 'header.profileAlt');
  assert.equal(avatar.props.accessibilityState.expanded, true);
});

test('successful logout closes the profile menu', async () => {
  const chrome = loadChrome();
  chrome.openMenu();
  await chrome.menuProps().onLogout();
  assert.equal(chrome.menuProps().visible, false);
});

test('expired logout closes the menu after the session is invalidated', async () => {
  let chrome;
  chrome = loadChrome({
    signOut: async () => {
      chrome.state.account = null;
      chrome.state.status = 'anonymous';
      throw new ApiError(401);
    },
  });
  chrome.openMenu();
  await chrome.menuProps().onLogout();
  assert.equal(chrome.menuProps().visible, false);
});

test('failed logout keeps the session and displays a retryable error', async () => {
  const account = { id: 'account-id', email: 'explorer@example.test', username: null };
  const chrome = loadChrome({
    account,
    signOut: async () => { throw new ApiError(500); },
  });
  chrome.openMenu();
  await chrome.menuProps().onLogout();
  assert.equal(chrome.state.account, account);
  assert.equal(chrome.menuProps().visible, true);
  assert.equal(chrome.menuProps().error, 'auth.logoutFailed');
});

test('logout ignores duplicate submissions while pending', async () => {
  let finish;
  let calls = 0;
  const chrome = loadChrome({
    signOut: () => {
      calls++;
      return new Promise((resolve) => { finish = resolve; });
    },
  });
  chrome.openMenu();
  const { onLogout } = chrome.menuProps();
  const first = onLogout();
  const duplicate = onLogout();
  assert.equal(calls, 1);
  assert.equal(chrome.menuProps().pending, true);
  finish();
  await Promise.all([first, duplicate]);
  assert.equal(chrome.menuProps().visible, false);
});

test('profile menu displays specific logout error details and clears error on dismiss', async () => {
  const tree = loadProfileMenu()({
    visible: true, email: 'explorer@example.test', pending: false,
    error: 'Session already closed', onDismiss() {}, onLogout() {},
  });
  assert.ok(nodes(tree).some(
    (node) => node.type.name === 'Notice' && node.props.title === 'auth.logoutFailed'
      && node.props.description === 'Session already closed',
  ));

  const chrome = loadChrome({
    signOut: async () => { throw new ApiError(500); },
  });
  chrome.openMenu();
  await chrome.menuProps().onLogout();
  assert.equal(chrome.menuProps().error, 'auth.logoutFailed');
  chrome.menuProps().onDismiss();
  assert.equal(chrome.menuProps().visible, false);
  assert.equal(chrome.menuProps().error, undefined);
});
