import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import type { ExpoConfig } from 'expo/config';
type Mod = (
  config: ExpoConfig & {
    modResults: unknown;
    modRequest: { platform: 'ios'; modName: string };
  },
) => Promise<{ modResults: unknown }>;
type ConfigPlugin = (
  config: ExpoConfig,
) => ExpoConfig & { mods: { ios: Record<string, Mod> } };

const load = createRequire(import.meta.url);
const plugin = load('../plugins/withSceneLifecycle.js') as ConfigPlugin;
type Delegate = { contents: string; language: 'swift' };

test('Expo generates a single iOS scene delegate and preserves link handling', async () => {
  const config = plugin({ name: 'CivicTrace', slug: 'civictrace' });
  const run = async <T>(name: string, modResults: T) => {
    const apply = config.mods?.ios?.[name];
    assert.ok(apply);
    const output = await apply({
      ...config,
      modResults,
      modRequest: { platform: 'ios', modName: name },
    });
    return output.modResults as T;
  };
  const plist = await run<Record<string, unknown>>('infoPlist', {});
  assert.match(
    JSON.stringify(plist.UIApplicationSceneManifest),
    /CivicTraceSceneDelegate/,
  );
  const delegate = await run<Delegate>('appDelegate', {
    language: 'swift',
    contents:
      'var window: UIWindow?\n#if os(iOS) || os(tvOS)\n    window = UIWindow(frame: UIScreen.main.bounds)\n#endif',
  });
  assert.match(delegate.contents, /UIWindow\(windowScene: windowScene\)/);
  assert.match(delegate.contents, /openURLContexts/);
  assert.match(delegate.contents, /connection.userActivities/);
  assert.doesNotMatch(delegate.contents, /UIScreen.main.bounds/);
  const repeated = await run('appDelegate', delegate);
  assert.equal(repeated.contents, delegate.contents);
});
