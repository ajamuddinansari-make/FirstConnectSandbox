import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  BackHandler,
  ToastAndroid,
  Animated,
  Easing,
  Platform,
  PermissionsAndroid,
  Alert,
} from 'react-native';
import { WebView } from 'react-native-webview';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const Home = () => {
  const webViewRef = useRef(null);

  const [canGoBack, setCanGoBack] = useState(false);
  const [backPressCount, setBackPressCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [userId, setUserId] = useState(null);
  const [fcmToken, setFcmToken] = useState(null);
  const [isTokenSent, setIsTokenSent] = useState(false);

  const progress = useRef(new Animated.Value(0)).current;

  // -----------------------------
  // NOTIFICATION PERMISSIONS
  // -----------------------------
  useEffect(() => {
    const init = async () => {
      try {
        // Android 13+
        if (Platform.OS === 'android' && Platform.Version >= 33) {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
        }

        // iOS permission (IMPORTANT)
        if (Platform.OS === 'ios') {
          await messaging().requestPermission();
        }

        await createNotificationChannel();
        await getFCMToken();
      } catch (e) {
        console.log('Init error:', e);
      }
    };

    init();
  }, []);

  // -----------------------------
  // NOTIFE CHANNEL
  // -----------------------------
  const createNotificationChannel = async () => {
    if (Platform.OS === 'android') {
      await notifee.createChannel({
        id: 'default',
        name: 'Default Channel',
        importance: AndroidImportance.HIGH,
      });
    }
  };

  // -----------------------------
  // FCM TOKEN
  // -----------------------------
  const getFCMToken = async () => {
    try {
       await messaging().registerDeviceForRemoteMessages();

      const token = await messaging().getToken();
      setFcmToken(token);
      console.log('FCM Token:', token);
    } catch (e) {
      console.log('FCM error:', e);
    }
  };

  // -----------------------------
  // SEND TOKEN TO BACKEND
  // -----------------------------
  useEffect(() => {
    if (userId && fcmToken && !isTokenSent) {
      sendFcmTokenToBackend(userId, fcmToken);
    }
  }, [userId, fcmToken]);

  const sendFcmTokenToBackend = async (userId, token) => {
    try {
      const response = await fetch(
        'https://firstconnectbackend.cognigixdemo.com/api/addFcmToken',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appData: { USER_ID: userId, FCM_TOKEN: token },
          }),
        }
      );

      if (response.ok) {
        setIsTokenSent(true);
      }
    } catch (e) {
      console.log('Backend error:', e);
    }
  };

  // -----------------------------
  // FOREGROUND NOTIFICATION
  // -----------------------------
  useEffect(() => {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      try {
        await notifee.displayNotification({
          title: remoteMessage.notification?.title || 'Notification',
          body: remoteMessage.notification?.body || '',
          android: {
            channelId: 'default',
            smallIcon: 'ic_launcher',
          },
        });
      } catch (e) {
        console.log('Foreground error:', e);
      }
    });

    return unsubscribe;
  }, []);

  // -----------------------------
  // BACKGROUND / CLOSED APP OPEN
  // -----------------------------
  useEffect(() => {
    messaging().onNotificationOpenedApp(remoteMessage => {
      const url = remoteMessage?.data?.url;
      if (url) {
        webViewRef.current?.injectJavaScript(
          `window.location.href="${url}"; true;`
        );
      }
    });

    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        const url = remoteMessage?.data?.url;
        if (url) {
          webViewRef.current?.injectJavaScript(
            `window.location.href="${url}"; true;`
          );
        }
      });
  }, []);

  // -----------------------------
  // BACK BUTTON (ANDROID ONLY UI ALERT)
  // -----------------------------
  const handleBackPress = useCallback(() => {
    if (canGoBack) {
      webViewRef.current?.goBack();
      return true;
    }

    if (backPressCount === 0) {
      setBackPressCount(1);

      if (Platform.OS === 'android') {
        ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
      } else {
        Alert.alert('Exit App', 'Press back again to exit');
      }

      setTimeout(() => setBackPressCount(0), 2000);
      return true;
    }

    BackHandler.exitApp();
    return true;
  }, [canGoBack, backPressCount]);

  useEffect(() => {
    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress
    );
    return () => sub.remove();
  }, [handleBackPress]);

  // -----------------------------
  // PROGRESS BAR
  // -----------------------------
  const onLoadProgress = ({ nativeEvent }) => {
    setIsLoading(nativeEvent.progress < 1);

    Animated.timing(progress, {
      toValue: nativeEvent.progress,
      duration: 100,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  };

  // -----------------------------
  // WEBVIEW JS
  // -----------------------------
  const injectedJS = `
    document.addEventListener('contextmenu', e => e.preventDefault());
    const style = document.createElement('style');
    style.innerHTML = '* { user-select:none !important; -webkit-user-select:none !important; -webkit-touch-callout:none !important; }';
    document.head.appendChild(style);
    true;
  `;

  const handleNavigationChange = navState => {
    setCanGoBack(navState.canGoBack);

    if (navState.url.includes('/user/home')) {
      setTimeout(() => {
        webViewRef.current?.injectJavaScript(`
          (function() {
            try {
              const appState = localStorage.getItem('app-state');
              window.ReactNativeWebView.postMessage(
                JSON.stringify({ type: 'APP_STATE', value: appState })
              );
            } catch(e) {}
          })();
          true;
        `);
      }, 1000);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {isLoading && (
        <Animated.View
          style={[
            styles.progressBar,
            {
              width: progress.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: 'https://oldfirstconnectuser.cognigixdemo.com' }}
        style={{ flex: 1 }}
        injectedJavaScriptBeforeContentLoaded={injectedJS}
        javaScriptEnabled
        domStorageEnabled
        onLoadProgress={onLoadProgress}
        onNavigationStateChange={handleNavigationChange}
        onMessage={event => {
          try {
            const data = JSON.parse(event.nativeEvent.data);
            if (data.type === 'APP_STATE') {
              const parsed = JSON.parse(data.value);
              setUserId(parsed?.auth?.UDID);
            }
          } catch (e) {
            console.log(e);
          }
        }}
      />
    </SafeAreaView>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: { flex: 1 },
  progressBar: { height: 3, backgroundColor: '#2196F3' },
});