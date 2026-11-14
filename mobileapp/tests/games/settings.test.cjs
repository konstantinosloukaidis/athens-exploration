const assert = require('node:assert/strict');
const path = require('node:path');
const { beforeEach, test } = require('node:test');
const React = require('react');
const i18next = require('i18next');
const loadModule = require('../helpers/loadModule.cjs');
const en = require('../../src/i18n/locales/en.json');
const el = require('../../src/i18n/locales/el.json');

const root = path.resolve(__dirname, '../..');
const { useGameSetupStore: store } = loadModule(path.join(root, 'src/stores/gameSetupStore.ts'));
const storeModule = { useGameSetupStore: (selector) => selector(store.getState()) };
beforeEach(() => store.setState(store.getInitialState(), true));
const i18n = i18next.createInstance();
i18n.init({ lng: 'el', fallbackLng: 'en', returnEmptyString: false, initAsync: false, resources: { en: { translation: en }, el: { translation: el } } });
const overrides = {
  'react-i18next': { useTranslation: () => ({ t: i18n.t.bind(i18n) }) },
  '../../components/AppChrome': { default: 'AppChrome' },
  '../../stores/gameSetupStore': storeModule,
  '../../src/stores/gameSetupStore': storeModule,
  '../../../src/stores/gameSetupStore': storeModule,
  react: {
    ...React,
    useEffect: (effect) => effect(),
    useReducer: (_reducer, initial) => [initial, () => {}],
  },
};
const { gameCatalogPreviews } = loadModule(path.join(root, 'src/features/games/previewData.ts'));

function elements(tree) {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...elements(tree.props.children)];
}

function expanded(tree) {
  if (Array.isArray(tree)) return tree.map(expanded);
  if (!React.isValidElement(tree)) return tree;
  if (typeof tree.type === 'function') return expanded(tree.type(tree.props));
  return React.cloneElement(tree, {}, expanded(tree.props.children));
}

function route(filename, gameId, canGoBack = true) {
  const calls = [];
  const router = {
    canGoBack: () => canGoBack,
    back: () => calls.push('back'),
    push: (href) => calls.push(href),
    replace: (href) => calls.push(href),
  };
  const component = loadModule(path.join(root, filename), {
    ...overrides,
    'expo-router': { useRouter: () => router, useLocalSearchParams: () => ({ gameId }), Redirect: 'Redirect' },
  }).default;
  return { tree: component(), calls };
}

test('every catalog game opens its own settings and preserves selection when changing games', () => {
  for (const game of gameCatalogPreviews) {
    const catalog = route('app/lobbies/create.tsx', game.id);
    assert.equal(store.getState().selectedGameId, game.id);
    catalog.tree.props.onConfigure(game.id);
    assert.equal(catalog.calls[0].pathname, '/lobbies/settings/[gameId]');
    assert.equal(catalog.calls[0].params.gameId, game.id);

    const settings = route('app/lobbies/settings/[gameId].tsx', game.id);
    assert.equal(settings.tree.props.game.id, game.id);
    settings.tree.props.onChangeGame();
    assert.deepEqual(settings.calls, ['back']);

    const directSettings = route('app/lobbies/settings/[gameId].tsx', game.id, false);
    directSettings.tree.props.onChangeGame();
    const destination = directSettings.calls[0];
    assert.equal(destination.pathname, '/lobbies/create');
    assert.equal(destination.params.gameId, game.id);
    route('app/lobbies/create.tsx', destination.params.gameId);
    assert.equal(store.getState().selectedGameId, game.id);
  }
});

test('unknown, missing and repeated settings IDs redirect instead of showing a different game', () => {
  store.getState().selectGame('acropolis');
  for (const id of [undefined, '', 'museum', 'PLAKA', ['plaka', 'agora']]) {
    const settings = route('app/lobbies/settings/[gameId].tsx', id);
    assert.equal(settings.tree.type, 'Redirect');
    assert.equal(settings.tree.props.href, '/lobbies/create');
    assert.deepEqual(settings.calls, []);
    if (id !== undefined) assert.equal(route('app/lobbies/create.tsx', id).tree.type, 'Redirect');
    assert.equal(store.getState().selectedGameId, 'acropolis');
  }
});

test('catalog restores the chosen game as selected and expanded, and configures that game', () => {
  const Screen = loadModule(path.join(root, 'src/features/games/GameCatalogScreen.tsx'), {
    ...overrides,
  }).default;
  for (const game of gameCatalogPreviews) {
    store.getState().selectGame(game.id);
    const calls = [];
    const tree = Screen({ onBack() {}, onConfigure: (id) => calls.push(id) });
    const cards = elements(tree).filter((element) => element.type.name === 'ExpandableCard');
    const selected = cards.filter((card) => card.props.selected);
    assert.equal(selected.length, 1);
    assert.equal(selected[0].props.title, i18n.t(`gameCatalog.games.${game.id}.title`));
    assert.equal(selected[0].props.expanded, true);
    selected[0].props.footer.props.onPress();
    assert.deepEqual(calls, [game.id]);
  }
});

test('catalog selection is shared with settings and survives reopening without route parameters', () => {
  let expansion;
  const Screen = loadModule(path.join(root, 'src/features/games/GameCatalogScreen.tsx'), {
    ...overrides,
    react: {
      ...React,
      useEffect: (effect) => effect(),
      useReducer: (reducer, initial) => {
        expansion ??= initial;
        return [expansion, (action) => { expansion = reducer(expansion, action); }];
      },
    },
  }).default;
  const cards = () => elements(Screen({ onBack() {} })).filter((element) => element.type.name === 'ExpandableCard');
  cards().find((card) => card.props.title === en.gameCatalog.games.acropolis.title).props.onToggle();
  assert.equal(store.getState().selectedGameId, 'plaka');
  cards().find((card) => card.props.title === en.gameCatalog.games.agora.title).props.footer.props.onPress();
  assert.equal(store.getState().selectedGameId, 'agora');
  cards();
  assert.ok(cards().find((card) => card.props.selected).props.expanded);

  const settings = route('app/lobbies/settings/[gameId].tsx', store.getState().selectedGameId);
  assert.equal(settings.tree.props.game.id, 'agora');
  settings.tree.props.onChangeGame();
  const reopened = route('app/lobbies/create.tsx');
  expansion = undefined;
  const selected = elements(reopened.tree.type(reopened.tree.props)).find((element) => element.type.name === 'ExpandableCard' && element.props.selected);
  assert.equal(selected.props.title, en.gameCatalog.games.agora.title);
  assert.equal(selected.props.expanded, true);
});

test('settings render the selected summary, fixed City parameters and disabled creation with Greek fallback', () => {
  const Screen = loadModule(path.join(root, 'src/features/games/GameSettingsScreen.tsx'), overrides).default;
  for (const game of gameCatalogPreviews) {
    let changes = 0;
    const tree = expanded(Screen({ game, onChangeGame: () => changes++ }));
    const nodes = elements(tree);
    const text = nodes.filter((node) => node.type === 'Text').map((node) => node.props.children);
    assert.ok(text.includes(en.gameCatalog.games[game.id].title));
    assert.ok(text.includes(en.gameCatalog.games[game.id].district));
    assert.ok(text.includes('2 Threads'));
    assert.ok(text.includes('3 Sites'));
    assert.ok(text.includes('30 min maximum'));
    assert.ok(text.includes('1 Active Thread'));
    assert.ok(text.includes('1 Team / 2 Explorers'));
    assert.ok(text.includes('30 Minutes'));
    assert.ok(text.includes(en.gameSettings.previewDescription));
    assert.ok(!text.some((value) => typeof value === 'string' && /35|45|60|Lobby Created|Generating/.test(value)));
    assert.equal(nodes.find((node) => node.type === 'Image').props.source, game.image);

    const confirmation = nodes.find((node) => node.type === 'Pressable'
      && elements(node).some((child) => child.type === 'Text' && child.props.children === en.gameSettings.confirm));
    assert.equal(confirmation.props.disabled, true);
    assert.equal(confirmation.props.accessibilityState.disabled, true);
    assert.equal(confirmation.props.onPress, undefined);
    nodes.find((node) => node.props.accessibilityLabel === en.gameSettings.changeGame).props.onPress();
    nodes.find((node) => node.type === 'Pressable'
      && elements(node).some((child) => child.type === 'Text' && child.props.children === en.gameSettings.back)).props.onPress();
    assert.equal(changes, 2);
  }
});

test('locale keys match and settings Greek translations remain user-owned', () => {
  function keys(value, prefix = '') {
    return Object.entries(value).flatMap(([key, entry]) => typeof entry === 'object'
      ? keys(entry, `${prefix}${key}.`) : [`${prefix}${key}`]).sort();
  }
  assert.deepEqual(keys(en), keys(el));
  assert.ok(Object.values(el.gameSettings).every((value) => value === ''));
});
