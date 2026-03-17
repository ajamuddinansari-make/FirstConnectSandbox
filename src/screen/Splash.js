import { View, Text, ImageBackground, StyleSheet } from 'react-native'
import React, { useEffect } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import { moderateScale } from '../components/Responsive';


const Splash = ({navigation}) => {

    useEffect(() => {
     navigateToHome()
    }, [])



  const navigateToHome = () => {
    
    setTimeout(() => {
      navigation.replace("Home")  
    } , 2000)
  }   


  return (
    <SafeAreaView style={{flex: 1}} >
       <ImageBackground
        source={require('../assets/images/Splash.png')}
        style={styles.container}
        resizeMode='cover'
      />
      {/* <Text>Splash</Text> */}
    </SafeAreaView>
  )
}


const styles =  StyleSheet.create ({
      container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: moderateScale(24),
    fontWeight: 'bold',
    color: '#fff'
  }
})

export default Splash


