// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

let tsParserPath = null;
try {
  tsParserPath = require.resolve('@typescript-eslint/parser', {
    paths: [require.resolve('eslint-config-expo/flat')],
  });
} catch {
  tsParserPath = null;
}

const resolvedExpoConfig = tsParserPath
  ? expoConfig.map((entry) => {
      const parsers = entry?.settings?.['import/parsers'];
      if (!parsers || !('@typescript-eslint/parser' in parsers)) return entry;
      const nextParsers = { ...parsers };
      const exts = nextParsers['@typescript-eslint/parser'];
      delete nextParsers['@typescript-eslint/parser'];
      nextParsers[tsParserPath] = exts;
      return {
        ...entry,
        settings: {
          ...entry.settings,
          'import/parsers': nextParsers,
        },
      };
    })
  : expoConfig;

module.exports = defineConfig([
  resolvedExpoConfig,
  {
    ignores: ['dist/*'],
  },
]);
