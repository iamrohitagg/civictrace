// Some resource-bundle podspecs still request iOS 9. Xcode 27 rejects them.
const { withPodfile } = require('expo/config-plugins');
module.exports = function withPodDeploymentTarget(config) {
  return withPodfile(config, (mod) => {
    const marker = 'post_install do |installer|';
    const patch = `
    # Align legacy resource bundles with the CivicTrace deployment target.
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |configuration|
        current = configuration.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        if current && current.match?(/^\\d/) && Gem::Version.new(current) < Gem::Version.new('15.1')
          configuration.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '15.1'
        end
      end
    end`;
    if (!mod.modResults.contents.includes(patch)) {
      if (!mod.modResults.contents.includes(marker))
        throw new Error('CocoaPods post_install hook is missing.');
      mod.modResults.contents = mod.modResults.contents.replace(
        marker,
        marker + patch,
      );
    }
    return mod;
  });
};
