// Config de Metro de Expo con los debug IDs de Sentry (para asociar errores a source maps).
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
