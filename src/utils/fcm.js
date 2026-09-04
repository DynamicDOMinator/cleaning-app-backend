const { getFirebaseMessaging } = require('../config/firebase');
const logger = require('./logger');

/**
 * Send FCM push notification to single device
 */
const sendPushNotification = async ({ token, title, body, data = {}, imageUrl = null }) => {
  try {
    const messaging = getFirebaseMessaging();
    if (!messaging || !token) return null;

    const message = {
      token,
      notification: { title, body, ...(imageUrl && { imageUrl }) },
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
      android: {
        priority: 'high',
        notification: { channelId: 'default', sound: 'default', clickAction: 'FLUTTER_NOTIFICATION_CLICK' },
      },
      apns: {
        payload: { aps: { alert: { title, body }, sound: 'default', badge: 1 } },
        headers: { 'apns-priority': '10' },
      },
    };

    const result = await messaging.send(message);
    return result;
  } catch (error) {
    logger.error('FCM push notification error:', error.message);
    return null;
  }
};

/**
 * Send to multiple tokens (multicast)
 */
const sendMulticastNotification = async ({ tokens, title, body, data = {}, imageUrl = null }) => {
  try {
    const messaging = getFirebaseMessaging();
    if (!messaging || !tokens?.length) return null;

    const message = {
      tokens: tokens.filter(Boolean),
      notification: { title, body, ...(imageUrl && { imageUrl }) },
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
      android: { priority: 'high' },
      apns: { payload: { aps: { sound: 'default', badge: 1 } } },
    };

    const result = await messaging.sendEachForMulticast(message);
    logger.info(`Multicast sent: ${result.successCount} success, ${result.failureCount} failures`);
    return result;
  } catch (error) {
    logger.error('FCM multicast error:', error.message);
    return null;
  }
};

/**
 * Send to topic
 */
const sendTopicNotification = async ({ topic, title, body, data = {} }) => {
  try {
    const messaging = getFirebaseMessaging();
    if (!messaging) return null;

    const message = {
      topic,
      notification: { title, body },
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
    };

    return await messaging.send(message);
  } catch (error) {
    logger.error('FCM topic notification error:', error.message);
    return null;
  }
};

module.exports = { sendPushNotification, sendMulticastNotification, sendTopicNotification };
