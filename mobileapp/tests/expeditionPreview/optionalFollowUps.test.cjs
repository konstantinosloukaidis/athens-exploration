const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const loadModule = require('../helpers/loadModule.cjs');

const root = path.resolve(__dirname, '../..');

const followUp = {
  id: 'follow-up-a1',
  questionKey: 'expeditionPreview.content.followUpQuestion',
  optionKeys: [
    'expeditionPreview.content.optionSophocles',
    'expeditionPreview.content.optionHomer',
    'expeditionPreview.content.optionHerodotus',
  ],
  correctOptionIndex: 0,
};

function elements(tree) {
  if (Array.isArray(tree)) return tree.flatMap(elements);
  if (!React.isValidElement(tree)) return [];
  return [tree, ...elements(tree.props.children)];
}

function screen(props = {}) {
  const OptionalFollowUpsScreen = loadModule(
    path.join(root, 'src/features/expeditionPreview/OptionalFollowUpsScreen.tsx'),
    { 'react-i18next': { useTranslation: () => ({ t: (key) => key }) } },
  ).default;

  return elements(OptionalFollowUpsScreen({
    followUp,
    answered: false,
    correctOptionIndex: followUp.correctOptionIndex,
    onSelectOption() {},
    onContinueLocationPlay() {},
    onSkip() {},
    ...props,
  }));
}

test('selecting an option reports the selected index', () => {
  const selected = [];
  const tree = screen({ onSelectOption: (index) => selected.push(index) });
  const optionButton = tree.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.content.optionHomer'
  ));

  optionButton.props.onPress();
  assert.deepEqual(selected, [1]);
});

test('answered state shows localized correct and incorrect feedback', () => {
  const correctTree = screen({ answered: true, selectedOptionIndex: 0, correctOptionIndex: 0 });
  const incorrectTree = screen({ answered: true, selectedOptionIndex: 2, correctOptionIndex: 0 });

  assert.ok(correctTree.some((element) => (
    element.type?.name === 'Notice'
      && element.props.description === 'expeditionPreview.followUps.correct'
  )));
  assert.ok(incorrectTree.some((element) => (
    element.type?.name === 'Notice'
      && element.props.description === 'expeditionPreview.followUps.incorrect'
  )));

  const correctOptionWhenWrong = incorrectTree.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.content.optionSophocles'
  ));
  assert.equal(correctOptionWhenWrong.props.icon, 'check-circle');
});

test('skip and continue actions call distinct callbacks', () => {
  const skipped = [];
  const continued = [];
  const tree = screen({
    onSkip: () => skipped.push(true),
    onContinueLocationPlay: () => continued.push(true),
  });

  const skipButton = tree.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.followUps.skip'
  ));
  const continueButton = tree.find((element) => (
    element.type?.name === 'Button'
      && element.props.label === 'expeditionPreview.followUps.continue'
  ));

  skipButton.props.onPress();
  continueButton.props.onPress();

  assert.deepEqual(skipped, [true]);
  assert.deepEqual(continued, [true]);
});

test('follow-up screen does not render points or rewards UI', () => {
  const tree = screen();
  const labels = tree
    .filter((element) => element.type?.name === 'Button' || element.type === 'Text')
    .map((element) => String(element.props.label ?? element.props.children ?? ''))
    .join(' ')
    .toLowerCase();

  assert.equal(labels.includes('points'), false);
  assert.equal(labels.includes('reward'), false);
});
