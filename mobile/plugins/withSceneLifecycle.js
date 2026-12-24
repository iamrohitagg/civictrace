// Expo SDK 55 still creates a screen-based window. SDK 27 requires a scene.
const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

const scene = `
class CivicTraceSceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
             options connection: UIScene.ConnectionOptions) {
    guard let windowScene = scene as? UIWindowScene,
          let app = UIApplication.shared.delegate as? AppDelegate,
          let factory = app.reactNativeFactory else { return }
    let window = UIWindow(windowScene: windowScene)
    self.window = window
    app.window = window
    var options = app.launchOptions ?? [:]
    if let context = connection.urlContexts.first {
      options[.url] = context.url
    }
    if let activity = connection.userActivities.first {
      options[.userActivityDictionary] = [UIApplication.LaunchOptionsKey.userActivityType: activity.activityType,
                                          "UIApplicationLaunchOptionsUserActivityKey": activity]
    }
    factory.startReactNative(withModuleName: "main", in: window, launchOptions: options)
    window.makeKeyAndVisible()
  }

  func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    for context in contexts {
      var options: [UIApplication.OpenURLOptionsKey: Any] = [.openInPlace: context.options.openInPlace]
      options[.sourceApplication] = context.options.sourceApplication
      options[.annotation] = context.options.annotation
      _ = app.application(UIApplication.shared, open: context.url, options: options)
    }
  }

  func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
    guard let app = UIApplication.shared.delegate as? AppDelegate else { return }
    _ = app.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
  }
}
`;
module.exports = function withSceneLifecycle(config) {
  withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName:
              '$(PRODUCT_MODULE_NAME).CivicTraceSceneDelegate',
          },
        ],
      },
    };
    return mod;
  });
  return withAppDelegate(config, (mod) => {
    const source = mod.modResults.contents;
    if (source.includes('class CivicTraceSceneDelegate')) return mod;
    const launch =
      /#if os\(iOS\) \|\| os\(tvOS\)\s+window = UIWindow\(frame: UIScreen.main.bounds\)[\s\S]*?#endif/;
    if (!launch.test(source) || !source.includes('var window: UIWindow?'))
      throw new Error(
        'Review the Expo AppDelegate template before enabling scene support.',
      );
    mod.modResults.contents =
      source
        .replace(
          'var window: UIWindow?',
          'var window: UIWindow?\n  var launchOptions: [UIApplication.LaunchOptionsKey: Any]?',
        )
        .replace(launch, '    self.launchOptions = launchOptions') + scene;
    return mod;
  });
};
