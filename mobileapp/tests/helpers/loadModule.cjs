const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Load TypeScript modules without requiring a native renderer.
function loadModule(filename, overrides = {}) {
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    fileName: filename,
  }).outputText;
  const module = { exports: {} };
  const localRequire = (name) => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name === 'react-native') {
      return {
        Pressable: 'Pressable', Text: 'Text', TextInput: 'TextInput', View: 'View', Image: 'Image', ScrollView: 'ScrollView',
        StyleSheet: { create: (styles) => styles },
      };
    }
    if (name === '@expo/vector-icons') return { MaterialIcons: 'MaterialIcons' };
    if (name.startsWith('.')) {
      const target = path.resolve(path.dirname(filename), name);
      if (/\.(png|jpe?g)$/.test(target)) {
        assert.ok(fs.existsSync(target), `Missing image ${target}`);
        return target;
      }
      const resolved = ['.ts', '.tsx'].map((extension) => target + extension).find(fs.existsSync);
      assert.ok(resolved, `Cannot resolve ${name} from ${filename}`);
      return loadModule(resolved, overrides);
    }
    return require(name);
  };
  vm.runInNewContext(source, {
    module, exports: module.exports, require: localRequire,
    process, URL, URLSearchParams, Headers, fetch: (...args) => fetch(...args),
    localStorage: globalThis.localStorage,
    addEventListener: (...args) => globalThis.addEventListener?.(...args),
    removeEventListener: (...args) => globalThis.removeEventListener?.(...args),
  }, { filename });
  return module.exports;
}

module.exports = loadModule;
