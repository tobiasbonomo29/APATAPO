const { getSentryExpoConfig } = require('@sentry/react-native/metro');
const path = require('path');
const config = getSentryExpoConfig(__dirname);
const original = config.resolver.resolveRequest;
config.resolver.resolveRequest = (ctx, name, platform) => {
  if (platform === 'web' && name === 'expo-notifications') {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'notif-web-stub.js') };
  }
  if (platform === 'web' && name === 'react-native-maps') {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'mapa-web-stub.js') };
  }
  return (original ?? ctx.resolveRequest)(ctx, name, platform);
};
module.exports = config;
