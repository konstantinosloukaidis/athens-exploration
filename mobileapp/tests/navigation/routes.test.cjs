const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function load(filename, params = {}) {
  const calls = [];
  const navigate = (href) => calls.push(href);
  const component = loadModule(path.join(root, filename), {
    'expo-router': {
      useRouter: () => ({ push: navigate, navigate }),
      useLocalSearchParams: () => params,
      Redirect: 'Redirect',
    },
    'react-i18next': { useTranslation: () => ({ t: (key) => key }) },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
  }).default;
  return { component, calls };
}

function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...nodes(tree.props.children)];
}

test('mode cards open City and Museum lobbies through the index route', () => {
  const { component: Index, calls } = load('app/index.tsx');
  const screen = Index();
  const cards = screen.type(screen.props).props.children.props.children;
  for (const [index, mode] of ['city', 'museum'].entries()) {
    const card = cards[index].type(cards[index].props);
    const pressable = card.type(card.props);
    assert.equal(pressable.type, 'Pressable');
    pressable.props.onPress();
    assert.equal(calls[index].pathname, '/lobbies/[mode]');
    assert.equal(calls[index].params.mode, mode);
  }
});

test('lobby buttons open Join in either mode and the catalog only in City mode', () => {
  for (const mode of ['city', 'museum']) {
    const { component: Route, calls } = load('app/lobbies/[mode].tsx', { mode });
    const screen = Route();
    const buttons = nodes(screen.type(screen.props)).filter((node) => node.type.name === 'Button');
    const join = buttons.find((button) => button.props.label === 'lobbies.join');
    const joinPressable = join.type(join.props);
    assert.equal(joinPressable.props.disabled, false);
    joinPressable.props.onPress();
    assert.equal(calls[0].pathname, '/lobbies/join');
    assert.equal(calls[0].params.mode, mode);
    const create = buttons.find((button) => button.props.label === 'lobbies.create');
    const createPressable = create.type(create.props);
    assert.equal(createPressable.props.disabled, mode === 'museum');
    if (mode === 'city') {
      createPressable.props.onPress();
      assert.equal(calls[1], '/lobbies/create');
    }
  }
});

test('shared footer opens Explore and Personal Lobbies, including returning from Museum Join', () => {
  for (const mode of [undefined, 'city', 'museum']) {
    const { component: Chrome, calls } = load('src/components/AppChrome.tsx', { mode });
    const tree = Chrome({ activeTab: 'lobbies', children: 'Page content' });
    const items = nodes(tree);
    const explore = items.find((node) => node.type === 'Pressable' && node.props.accessibilityLabel === 'navigation.explore');
    const lobbies = items.find((node) => node.type === 'Pressable' && node.props.accessibilityLabel === 'navigation.lobbies');
    assert.equal(explore.props.accessibilityState.selected, false);
    assert.equal(lobbies.props.accessibilityState.selected, true);
    explore.props.onPress();
    assert.equal(calls[0], '/');
    lobbies.props.onPress();
    assert.equal(calls[1].pathname, '/lobbies/[mode]');
    assert.equal(calls[1].params.mode, mode === 'museum' ? 'museum' : 'city');
    assert.equal(items.filter((node) => node.type === 'Pressable').length, 2);
  }
});
