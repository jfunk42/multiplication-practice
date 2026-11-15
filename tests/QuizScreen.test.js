const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const { transformFileSync } = require('@babel/core');
const React = require('react');

const { code } = transformFileSync(path.join(__dirname, '../screens/QuizScreen.js'), {
  configFile: false,
  babelrc: false,
  presets: ['babel-preset-expo'],
  plugins: ['@babel/plugin-transform-modules-commonjs'],
});

function createQuiz() {
  const state = [];
  const effects = [];
  let cursor = 0;
  let mounted = false;
  const react = {
    ...React,
    useState(initialValue) {
      const index = cursor++;
      if (!(index in state)) state[index] = initialValue;
      return [state[index], (value) => {
        state[index] = typeof value === 'function' ? value(state[index]) : value;
      }];
    },
    useEffect(effect) {
      if (!mounted) effects.push(effect);
    },
  };
  const native = {
    View: 'View',
    Text: 'Text',
    TextInput: 'TextInput',
    TouchableOpacity: 'TouchableOpacity',
    StyleSheet: { create: (styles) => styles },
    Platform: { OS: 'android' },
    useWindowDimensions: () => ({ height: 900, width: 400 }),
  };
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    require(name) {
      if (name === 'react') return react;
      if (name === 'react-native') return native;
      if (name === 'react-native-safe-area-context') {
        return { SafeAreaView: 'SafeAreaView', useSafeAreaInsets: () => ({ bottom: 0 }) };
      }
      return require(name);
    },
    setTimeout() {
      throw new Error('Unexpected question transition');
    },
  });
  const QuizScreen = module.exports.default;
  const props = {
    route: { params: { range1: { min: 2, max: 2 }, range2: { min: 3, max: 3 }, numQuestions: 2 } },
    navigation: { replace() { throw new Error('Unexpected navigation'); } },
  };
  const render = () => {
    cursor = 0;
    return QuizScreen(props);
  };
  render();
  mounted = true;
  effects.forEach((effect) => effect());
  return render;
}

function findElement(tree, predicate) {
  if (!tree || typeof tree !== 'object') return undefined;
  if (predicate(tree)) return tree;
  for (const child of React.Children.toArray(tree.props?.children)) {
    const match = findElement(child, predicate);
    if (match) return match;
  }
}

test('scratch pad appears after an incorrect answer and only accepts digits', () => {
  const render = createQuiz();
  const scratchPad = () => findElement(render(), (element) => element.type === 'TextInput');
  assert.equal(scratchPad(), undefined);

  const zeroButton = findElement(render(), (element) =>
    element.type === 'TouchableOpacity' && element.props.children.props.children === '0');
  zeroButton.props.onPress();
  const submitButton = findElement(render(), (element) =>
    element.type === 'TouchableOpacity' && element.props.children.props.children === 'Submit Answer');
  submitButton.props.onPress();

  assert.equal(scratchPad().props.keyboardType, 'number-pad');
  for (const [input, expected] of [
    ['123', '123'],
    ['a1b2 + 3!', '123'],
    ['-12.5\n\t6', '1256'],
    ['00042', '00042'],
    ['letters only', ''],
    ['', ''],
  ]) {
    scratchPad().props.onChangeText(input);
    assert.equal(scratchPad().props.value, expected);
  }
});
