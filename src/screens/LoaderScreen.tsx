import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ImageBackground, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Loader'>;

const bg = require('../assets/bg_loader.png');

export default function LoaderScreen({ navigation }: Props) {
  useEffect(() => {
    const t = setTimeout(() => {
      navigation.replace('Onboarding');
    }, 5000);

    return () => clearTimeout(t);
  }, [navigation]);

  const html = useMemo(() => {
    return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1"
    />
    <style>
      html, body {
        margin: 0; padding: 0;
        width: 100%; height: 100%;
        background: transparent;
        overflow: hidden;
      }
      .wrap {
        width: 100%; height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent;
      }
      .box {
        width: 220px;
        height: 220px;
        background: #E54B3F;
        border-radius: 0px;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: translateZ(0);
        box-shadow: 0 18px 40px rgba(0,0,0,0.22);
      }

      svg { width: 150px; height: 150px; }

      .ring {
        transform-origin: 50% 50%;
        animation: spin 1.25s linear infinite;
      }
      .ring2 {
        transform-origin: 50% 50%;
        animation: spin2 1.25s linear infinite;
      }

      @keyframes spin {
        0%   { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      @keyframes spin2 {
        0%   { transform: rotate(360deg); }
        100% { transform: rotate(0deg); }
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="box">
        <svg viewBox="0 0 200 200" fill="none">
          <path class="ring"
            d="M40 95a60 60 0 0 1 120 0"
            stroke="#fff" stroke-width="18" stroke-linecap="round"
          />
          <path class="ring2"
            d="M55 120a45 45 0 0 0 90 0"
            stroke="#fff" stroke-width="18" stroke-linecap="round"
            opacity="0.95"
          />
          <path
            d="M92 64c10-6 22-8 36-4"
            stroke="#fff" stroke-width="18" stroke-linecap="round"
            opacity="0.95"
          />
        </svg>
      </div>
    </div>
  </body>
</html>
    `;
  }, []);

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={styles.center}>
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          style={styles.web}
          containerStyle={styles.webContainer}
          scrollEnabled={false}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          javaScriptEnabled
          domStorageEnabled
          renderToHardwareTextureAndroid
          androidLayerType="hardware"
          setBuiltInZoomControls={false}
          setDisplayZoomControls={false}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          automaticallyAdjustContentInsets={false}
          contentInsetAdjustmentBehavior="never"
          backgroundColor="transparent"
          opaque={false}
          pointerEvents="none"
          {...(Platform.OS === 'android'
            ? { mixedContentMode: 'always' as const }
            : null)}
        />
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  webContainer: {
    width: 260,
    height: 260,
    backgroundColor: 'transparent',
  },
  web: {
    width: 260,
    height: 260,
    backgroundColor: 'transparent',
  },
});
