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
  '../../components/AppChrome': { __esModule: true, default: 'AppChrome' },
  '../../stores/gameSetupStore': storeModule,
  react: {
    ...React,
    useEffect: (effect) => effect(),
    useReducer: (_reducer, initial) => [initial, () => {}],
  },
};

const game = {
  id: '00000000-0000-4000-8000-000000000001',
  version: 2,
  mode: 'city',
  title: 'Prepared backend game',
  description: 'Description from the backend.',
  demo: true,
  settings: {
    durationMinutes: 45,
    playerCapacity: 4,
    threadCount: 3,
    locationsPerThread: [1, 2, 2],
    maxActiveThreads: 2,
    optionalFollowUpsUnscored: true,
    teamCount: 2,
    playersPerTeam: 2,
  },
};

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

test('catalog renders backend game fields and configures the selected backend ID', () => {
  const Screen = loadModule(path.join(root, 'src/features/games/GameCatalogScreen.tsx'), overrides).default;
  const calls = [];
  const tree = Screen({ games: [game], loading: false, onBack() {}, onConfigure: (id) => calls.push(id) });
  assert.ok(!elements(tree).some((element) => element.type === 'AppChrome'));
  const card = elements(tree).find((element) => element.type.name === 'ExpandableCard');
  assert.equal(card.props.title, game.title);
  assert.ok(elements(card.props.summary)
    .some((element) => element.type.name === 'Badge' && element.props.label === en.gameCatalog.demo));
  assert.equal(card.props.children.props.children, game.description);
  card.props.footer.props.onPress();
  assert.equal(store.getState().selectedGameId, game.id);

  const selectedTree = Screen({ games: [game], loading: false, onBack() {}, onConfigure: (id) => calls.push(id) });
  const selectedCard = elements(selectedTree).find((element) => element.type.name === 'ExpandableCard');
  selectedCard.props.footer.props.onPress();
  assert.deepEqual(calls, [game.id]);
});

test('settings render backend-provided values and allow lobby creation', () => {
  const Screen = loadModule(path.join(root, 'src/features/games/GameSettingsScreen.tsx'), overrides).default;
  assert.ok(!elements(Screen({
    game, loading: false, creating: false, onCreate() {}, onChangeGame() {},
  })).some((element) => element.type === 'AppChrome'));
  let created = 0;
  const tree = expanded(Screen({
    game,
    loading: false,
    creating: false,
    onCreate: () => created++,
    onChangeGame() {},
  }));
  const values = elements(tree)
    .filter((element) => element.type === 'Text')
    .map((element) => element.props.children);
  assert.ok(values.includes('3 Threads'));
  assert.ok(values.includes('5 Sites'));
  assert.ok(values.includes('45 min maximum'));
  assert.ok(values.includes('4 players'));
  assert.ok(values.includes('2 active threads'));
  assert.ok(values.includes('Each team has 2 players (2 teams)'));
  const create = elements(tree).find((element) => element.type === 'Pressable'
    && elements(element).some((child) => child.type === 'Text' && child.props.children === en.gameSettings.confirm));
  assert.equal(create.props.disabled, false);
  create.props.onPress();
  assert.equal(created, 1);
});

test('create failures remain visible while keeping the create action retryable', () => {
  const Screen = loadModule(path.join(root, 'src/features/games/GameSettingsScreen.tsx'), overrides).default;
  const raw = Screen({
    game,
    loading: false,
    creating: false,
    error: 'Request failed (500)',
    onCreate() {},
    onChangeGame() {},
  });
  assert.ok(elements(raw).some((element) => element.type.name === 'Notice' && element.props.description === 'Request failed (500)'));
  const tree = expanded(raw);
  const create = elements(tree).find((element) => element.type === 'Pressable'
    && elements(element).some((child) => child.type === 'Text' && child.props.children === en.gameSettings.confirm));
  assert.equal(create.props.disabled, false);
});

test('catalog distinguishes empty, loading, and failed request states', () => {
  const Screen = loadModule(path.join(root, 'src/features/games/GameCatalogScreen.tsx'), overrides).default;
  const loading = elements(Screen({ games: [], loading: true, onBack() {} }));
  assert.ok(loading.some((element) => element.type === 'Text' && element.props.children === en.api.loading));
  const empty = elements(Screen({ games: [], loading: false, onBack() {} }));
  assert.ok(empty.some((element) => element.props.title === en.gameCatalog.emptyTitle));
  const failed = elements(Screen({ games: [], loading: false, error: 'Request failed (500)', onBack() {} }));
  assert.ok(failed.some((element) => element.props.description === 'Request failed (500)'));
});

test('locale keys match and Greek settings translations remain user-owned', () => {
  function keys(value, prefix = '') {
    return Object.entries(value).flatMap(([key, entry]) => typeof entry === 'object'
      ? keys(entry, `${prefix}${key}.`) : [`${prefix}${key}`]).sort();
  }
  assert.deepEqual(keys(en), keys(el));
  assert.ok(Object.values(el.gameSettings).every((value) => value === ''));
});
