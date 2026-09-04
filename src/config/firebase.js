const admin = require('firebase-admin');
const logger = require('../utils/logger');

let firebaseApp = null;

const initFirebase = () => {
  if (firebaseApp) return firebaseApp;

  try {
    if (!process.env.FIREBASE_PROJECT_ID) {
      logger.warn('Firebase not configured. Push notifications disabled.');
      return null;
    }

    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });

    logger.info('✅ Firebase initialized');
    return firebaseApp;
  } catch (error) {
    logger.error('Firebase initialization error:', error);
    return null;
  }
};

const getFirebaseMessaging = () => {
  if (!firebaseApp) initFirebase();
  if (!firebaseApp) return null;
  return admin.messaging();
};

module.exports = { initFirebase, getFirebaseMessaging };
