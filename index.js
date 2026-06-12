// /**
//  * @format
//  */

// import { AppRegistry } from 'react-native';
// import App from './App';
// import { name as appName } from './app.json';

// AppRegistry.registerComponent(appName, () => App);










import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

import messaging from '@react-native-firebase/messaging';

/**
 * 🔥 REQUIRED for iOS FCM
 * Must be called BEFORE getToken anywhere in app
 */
const setupFCM = async () => {
  try {
    await messaging().registerDeviceForRemoteMessages();
    console.log('FCM registered for remote messages');
  } catch (e) {
    console.log('FCM register error:', e);
  }
};

setupFCM();

AppRegistry.registerComponent(appName, () => App);