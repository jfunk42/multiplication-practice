const { withAppBuildGradle } = require('@expo/config-plugins');

const withAndroidResConfigs = (config) => {
  return withAppBuildGradle(config, (config) => {
    if (config.modResults.contents.includes('resConfigs')) {
      return config;
    }

    // Add resConfigs to defaultConfig
    config.modResults.contents = config.modResults.contents.replace(
      /defaultConfig\s*{/,
      `defaultConfig {
        resConfigs "en"`
    );

    return config;
  });
};

module.exports = withAndroidResConfigs;
