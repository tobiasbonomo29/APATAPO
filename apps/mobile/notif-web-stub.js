// Solo para capturas en web.
module.exports = {
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
  clearLastNotificationResponseAsync: async () => {},
  getExpoPushTokenAsync: async () => ({ data: '' }),
  getPermissionsAsync: async () => ({ status: 'undetermined', granted: false, canAskAgain: true }),
  requestPermissionsAsync: async () => ({ status: 'denied', granted: false, canAskAgain: false }),
  setNotificationChannelAsync: async () => null,
  setNotificationHandler: () => {},
  useLastNotificationResponse: () => null,
  addNotificationResponseReceivedListener: () => ({ remove() {} }),
  addPushTokenListener: () => ({ remove() {} }),
};
