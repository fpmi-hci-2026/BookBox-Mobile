import { registerRootComponent } from 'expo';
import React from 'react';
import { ActivityIndicator } from 'react-native';
import { useFonts } from 'expo-font';
import { Manrope_400Regular } from '@expo-google-fonts/manrope/400Regular';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { SourceSerif4_700Bold } from '@expo-google-fonts/source-serif-4/700Bold';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context';
import { Catalog } from './src/Catalog';
import { palette, styles } from './src/styles';

function App() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope: Manrope_400Regular,
    'Manrope-Bold': Manrope_700Bold,
    'Manrope-ExtraBold': Manrope_800ExtraBold,
    'Source-Serif-Bold': SourceSerif4_700Bold,
  });
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SafeAreaView style={styles.screen}>
        {fontsLoaded || fontError ? <Catalog /> : (
          <ActivityIndicator style={styles.fontLoader} color={palette.deep} accessibilityLabel="Подготовка каталога" />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

registerRootComponent(App);
