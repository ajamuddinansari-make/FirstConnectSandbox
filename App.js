import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import MainNavigator from './src/navigation/MainNavigator';

let ScreenshotPrevent;

if (Platform.OS === 'ios') {
  ScreenshotPrevent = require('react-native-screenshot-prevent').default;
}

const App = () => {
  useEffect(() => {
    if (Platform.OS === 'ios' && ScreenshotPrevent) {
      ScreenshotPrevent.enableSecureView();
    }

    return () => {
      if (Platform.OS === 'ios' && ScreenshotPrevent) {
        ScreenshotPrevent.disableSecureView();
      }
    };
  }, []);

  return (
    <NavigationContainer>
      <MainNavigator />
    </NavigationContainer>
  );
};

export default App;