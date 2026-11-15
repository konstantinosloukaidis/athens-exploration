const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

function elements(tree) {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...elements(tree.props.children)];
}

function screen(props = {}) {
  const AllLocationsCompletedScreen = loadModule(
    path.join(root, 'src/features/expeditionPreview/AllLocationsCompletedScreen.tsx'),
    {
      'react-i18next': {
        useTranslation: () => ({
          t: (key, values) => {
            if (key === 'gameCatalog.duration') {
              return `${values.minutes}m cap`;
            }
            if (key === 'expeditionPreview.finish.progress') {
              return `${values.completed}/${values.total} complete`;
            }
            return key;
          },
        }),
      },
    },
  ).default;

  return elements(AllLocationsCompletedScreen({
    completedLocationCount: 3,
    totalLocationCount: 3,
    sessionCapMinutes: 90,
    followUpsAvailable: false,
    onOpenFollowUps() {},
    onFinish() {},
    ...props,
  }));
}

test('renders completed totals and localized session cap label', () => {
  const tree = screen();
  const texts = tree.filter((element) => element.type === 'Text').map((element) => element.props.children);

  assert.ok(texts.includes('expeditionPreview.finish.title'));
  assert.ok(texts.includes('3/3 complete'));
  assert.ok(texts.includes('90m cap'));
});

test('shows follow-up action only when available', () => {
  const withoutFollowUps = screen({ followUpsAvailable: false });
  const withFollowUps = screen({ followUpsAvailable: true });

  const followUpWithout = withoutFollowUps.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.finish.followUps'
  ));
  assert.equal(followUpWithout, undefined);

  const followUpWith = withFollowUps.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.finish.followUps'
  ));
  assert.ok(followUpWith);
});

test('keeps finish explicit and bound to finish callback only', () => {
  const events = [];
  const tree = screen({
    followUpsAvailable: true,
    onOpenFollowUps: () => events.push('follow-ups'),
    onFinish: () => events.push('finish'),
  });

  const followUpButton = tree.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.finish.followUps'
  ));
  followUpButton.props.onPress();

  const finishButton = tree.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.finish.finish'
  ));
  finishButton.props.onPress();

  assert.deepEqual(events, ['follow-ups', 'finish']);
});
