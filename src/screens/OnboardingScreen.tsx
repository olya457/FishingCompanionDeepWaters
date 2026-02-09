import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const bg = require('../assets/bg_loader.png');
const panelBg = require('../assets/onb_panel.png');
const buttonBg = require('../assets/onb_button_bg.png');

const steps = [
  {
    key: '1',
    topImage: require('../assets/onb_top_1.png'),
    text:
      "Yo, I'm Martin. I've been on the water all my life — tackle, fish, quiet mornings and great history.\n\nHere I've collected everything I know about fishing, but without unnecessary fuss.\nCome in — I'll show you.",
    button: 'OKAY',
  },
  {
    key: '2',
    topImage: require('../assets/onb_top_2.png'),
    text:
      "Every day is a different catch.\n\nThe app suggests which fish we “catch” today.\nJust come in, watch and collect your daily series.\nNo rush — but with excitement.",
    button: 'GOOD',
  },
  {
    key: '3',
    topImage: require('../assets/onb_top_3.png'),
    text:
      "Here I have everything on the shelves:\n\n• fisherman's slang\n• bait recipes\n• notes about catches and places\n\nWrite down, invent, twist words — a fisherman loves creativity.",
    button: 'NEXT',
  },
  {
    key: '4',
    topImage: require('../assets/onb_top_4.png'),
    text:
      "You are here without registration — just a fisherman.\n\nI will protect your catches, places on the map and notes.\nFishing is a journey — not a result.",
    button: 'CONTINUE',
  },
] as const;

export default function OnboardingScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 760;

  const [stepIndex, setStepIndex] = useState(0);
  const step = useMemo(() => steps[stepIndex], [stepIndex]);
  const bottomPad = 30 + insets.bottom;
  const topOffset = (isSmall ? 10 : 18) + 30 + insets.top;
  const topImgW = Math.min(390, Math.round(width * (isTiny ? 0.80 : 0.84)));
  const topImgH = Math.round(topImgW * (isTiny ? 1.04 : 1.10));
  const panelW = Math.min(390, width - 32); 
  const panelMinH = isTiny ? 280 : isSmall ? 310 : 340;

  const btnW = Math.min(270, Math.round(panelW * 0.72));
  const btnH = isTiny ? 56 : 62;

  const fontSize = isTiny ? 13.5 : isSmall ? 14.5 : 15.5;
  const lineHeight = isTiny ? 18 : isSmall ? 20 : 22;

  const onPress = () => {
    if (stepIndex < steps.length - 1) setStepIndex((p) => p + 1);
    else navigation.replace('Home');
  };

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={styles.root}>
        <View style={[styles.topWrap, { paddingTop: topOffset }]}>
          <Image
            source={step.topImage}
            style={{ width: topImgW, height: topImgH }}
            resizeMode="contain"
          />
        </View>

        <View style={[styles.bottomWrap, { paddingBottom: bottomPad }]}>
          <ImageBackground
            source={panelBg}
            resizeMode="stretch"
            style={[
              styles.panel,
              {
                width: panelW,
                minHeight: panelMinH,
                paddingTop: isTiny ? 18 : 22,
                paddingBottom: isTiny ? 16 : 18,
                paddingHorizontal: isTiny ? 18 : 20,
              },
            ]}
          >
            <View style={styles.textBox}>
              <Text
                style={[
                  styles.panelText,
                  {
                    fontSize,
                    lineHeight,
                    maxWidth: panelW - 64, 
                  },
                ]}
              >
                {step.text}
              </Text>
            </View>

            <Pressable onPress={onPress} style={styles.btnWrap}>
              <ImageBackground
                source={buttonBg}
                resizeMode="stretch"
                style={[styles.btnBg, { width: btnW, height: btnH }]}
              >
                <Text style={[styles.btnText, { fontSize: isTiny ? 17 : 18 }]}>
                  {step.button}
                </Text>
              </ImageBackground>
            </Pressable>
          </ImageBackground>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  root: { flex: 1 },

  topWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  bottomWrap: {
    paddingHorizontal: 16,
    justifyContent: 'flex-end',
    alignItems: 'center', 
  },

  panel: {
    alignSelf: 'center',
    justifyContent: 'space-between',
  },

  textBox: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },

  panelText: {
    textAlign: 'center',
    color: '#2B2B2B',
    fontWeight: '800',
    flexShrink: 1, 
    ...(Platform.OS === 'android'
      ? { includeFontPadding: false, textAlignVertical: 'center' as const }
      : null),
  },

  btnWrap: {
    alignSelf: 'center',
    marginTop: 14,
  },

  btnBg: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  btnText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});
