import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Linking,
  Platform,
  Easing,
  BackHandler,
  ToastAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';

const INTERNAL_DOMAINS = [
  'firstconnectuser.cognigix.com',
  'firstconnectuser.cognigixdemo.com',
];

const Home = () => {
  const webViewRef = useRef(null);
  const backPressCount = useRef(0);

  const [isLoading, setIsLoading] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const [userId, setUserId] = useState(null);

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const backAction = () => {
      // If WebView can go back
      if (webViewRef.current && canGoBack) {
        webViewRef.current.goBack();
        return true;
      }

      // Double back press to exit
      if (backPressCount.current === 0) {
        backPressCount.current += 1;

        ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);

        setTimeout(() => {
          backPressCount.current = 0;
        }, 2000);

        return true;
      }

      BackHandler.exitApp();
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => backHandler.remove();
  }, [canGoBack]);

  const onLoadProgress = ({ nativeEvent }) => {
    const progressValue = nativeEvent.progress;
    setIsLoading(progressValue < 1);

    Animated.timing(progress, {
      toValue: progressValue,
      duration: 100,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  };

  const handleShouldStartLoad = request => {
    const url = request.url;

    if (!url || url === 'about:blank') return true;

    if (
      url.startsWith('tel:') ||
      url.startsWith('mailto:') ||
      url.startsWith('whatsapp:') ||
      url.startsWith('intent:')
    ) {
      Linking.openURL(url);
      return false;
    }

    try {
      const { hostname } = new URL(url);

      const isInternal = INTERNAL_DOMAINS.some(domain =>
        hostname.includes(domain),
      );

      if (!isInternal) {
        Linking.openURL(url);
        return false;
      }

      return true;
    } catch {
      return true;
    }
  };

  const handleNavigationChange = navState => {
    setCanGoBack(navState.canGoBack);

    if (navState.url.includes('/user/home')) {
      setTimeout(() => {
        webViewRef.current?.injectJavaScript(`
          (function() {
            try {
              var appState = localStorage.getItem('app-state');
              window.ReactNativeWebView.postMessage(
                JSON.stringify({ type: 'APP_STATE', value: appState })
              );
            } catch (e) {
              window.ReactNativeWebView.postMessage(
                JSON.stringify({ type: 'ERROR', message: e.message })
              );
            }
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
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={['*']}
        onLoadProgress={onLoadProgress}
        onNavigationStateChange={handleNavigationChange}
        onShouldStartLoadWithRequest={handleShouldStartLoad}
        allowsBackForwardNavigationGestures={true}
        onMessage={event => {
          try {
            const data = JSON.parse(event.nativeEvent.data);

            if (data.type === 'APP_STATE') {
              const parsed = JSON.parse(data.value);
              setUserId(parsed?.auth?.UDID);
            }
          } catch (error) {
            console.log('WebView message error:', error);
          }
        }}
      />

      {Platform.OS === 'ios' && (
        <View style={styles.overlay} pointerEvents="none" />
      )}
    </SafeAreaView>
  );
};

export default Home;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },

  progressBar: {
    height: 3,
    backgroundColor: '#2196F3',
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    zIndex: 999,
  },
});