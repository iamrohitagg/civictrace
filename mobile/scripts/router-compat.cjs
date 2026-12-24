// Expo Router 55 uses query-string 7 (CommonJS). The maintained URI decoder
// exports an ES default. Keep this bridge until Router drops query-string 7.
const { readFileSync, writeFileSync } = require('node:fs');
const entry = require.resolve('query-string');
const before = "const decodeComponent = require('decode-uri-component');";
const after =
  "const decodeComponent = require('decode-uri-component').default;";
const source = readFileSync(entry, 'utf8');
if (source.includes(before)) {
  writeFileSync(entry, source.replace(before, after));
} else if (!source.includes(after)) {
  throw new Error(
    'Review the query-string interop bridge after the Router upgrade.',
  );
}
const query = require('query-string');
if (query.parse('area=New%20Delhi').area !== 'New Delhi') {
  throw new Error('Router query parsing failed.');
}

// Xcode 27 checks UIAction.subtitle availability. Keep iOS 15.1 supported.
const { join, dirname } = require('node:path');
const swift = join(
  dirname(require.resolve('expo-router/package.json')),
  'ios/LinkPreview/LinkPreviewNativeActionView.swift',
);
const code = readFileSync(swift, 'utf8');
const unguarded =
  'if let subtitle = subtitle {\n      baseUiAction.subtitle = subtitle';
if (code.includes(unguarded)) {
  writeFileSync(
    swift,
    code.replace(
      unguarded,
      'if #available(iOS 16.0, *), let subtitle = subtitle {\n      baseUiAction.subtitle = subtitle',
    ),
  );
}
