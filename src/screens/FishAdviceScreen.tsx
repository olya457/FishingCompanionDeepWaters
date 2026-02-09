import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  Share,
  BackHandler,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const bg = require('../assets/bg_loader.png');
const panel = require('../assets/onb_panel.png');
const man = require('../assets/onb_top_1.png');
const btnBg = require('../assets/onb_button_bg.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Advice'>;

const TIPS = {
  tip1: {
    title: `Don’t start with long casts`,
    text:
      `Many fishermen immediately try to cast as far as possible, thinking that’s where the fish are. ` +
      `In fact, many catches are made closer to the shore, especially in the morning or evening. ` +
      `Fish often approach shallow water, where the water is warmer and there is more food. ` +
      `Start with short casts and gradually increase the distance — this way you will “read” the reservoir better and will not miss the active zone nearby.`,
  },
  tip2: {
    title: `Change the rhythm, not just the tackle`,
    text:
      `If there is no bite, most people immediately change the bait or tackle. But often the problem is not in this, but in the rhythm. ` +
      `Try a different casting pace, longer pauses or, conversely, more active movement. The fish react not only to the appearance of the bait, but also to its behavior. ` +
      `The same rig can work differently depending on the rhythm. Changing the pace is sometimes more effective than completely changing the equipment.`,
  },
  tip3: {
    title: `Watch the water, not just the float`,
    text:
      `The float or rod tip are important, but the water around you can tell you more. Circles on the surface, small splashes, movements near the shore or in the grass often indicate fish activity. ` +
      `Once you learn to notice these little things, you will begin to choose a place more consciously, and not at random. Fishing is not only about waiting, but also about constant observation.`,
  },
  tip4: {
    title: `Don’t ignore pauses`,
    text:
      `A pause is one of the most powerful tools. Many bites happen precisely when the bait is motionless. The fish often approaches cautiously, looks closely and only then decides to take it. ` +
      `If the movement is constant, this moment can be lost. Learn to take your time and give the water time. Sometimes it is the silence between movements that brings results.`,
  },
  tip5: {
    title: `Record not only the catch`,
    text:
      `Record not only what you caught, but also the conditions: weather, time, water conditions, your own mood. After a while, you will notice patterns that are not immediately visible. ` +
      `Such notes turn fishing from a coincidence into an experience. Even days without a catch become useful if you take something away from them. Fishing is a process of accumulating observations, not just a result.`,
  },
} as const;

type TipId = keyof typeof TIPS;

function Btn({
  title,
  onPress,
  w,
  h,
  fontSize,
}: {
  title: string;
  onPress: () => void;
  w: number;
  h: number;
  fontSize: number;
}) {
  return (
    <Pressable onPress={onPress} style={{ alignSelf: 'center' }}>
      <ImageBackground source={btnBg} resizeMode="stretch" style={[styles.btn, { width: w, height: h }]}>
        <Text style={[styles.btnText, { fontSize }]} numberOfLines={1}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function AdviceScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 780;
  const isNarrow = width < 360;

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions?.({ gestureEnabled: false, fullScreenGestureEnabled: false });
      if (Platform.OS === 'android') {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
        return () => sub.remove();
      }
      return;
    }, [navigation])
  );

  const tipId = route.params?.tipId as TipId;
  const tip = useMemo(() => TIPS[tipId] ?? TIPS.tip1, [tipId]);

  const layout = useMemo(() => {
    const panelW = Math.min(430, width - (isNarrow ? 24 : 36));

    const padH = isTiny ? 12 : 16;
    const padTop = isTiny ? 12 : 16;
    const padBottom = isTiny ? 12 : 14;

    const titleSize = isTiny ? 14 : isSmall ? 15 : 16;
    const textSize = isTiny ? 12.5 : 13;
    const lineH = isTiny ? 17 : 18;

    const btnW = isNarrow ? 150 : 140;
    const btnH = isTiny ? 40 : 44;
    const btnFont = isTiny ? 12.5 : 13;

    const manH = Math.round(Math.max(160, Math.min(220, height * (isTiny ? 0.22 : 0.28))));

    const headerTop = insets.top + (isTiny ? 8 : 14);

    return {
      panelW,
      padH,
      padTop,
      padBottom,
      titleSize,
      textSize,
      lineH,
      btnW,
      btnH,
      btnFont,
      manH,
      headerTop,
    };
  }, [width, height, insets.top, isTiny, isSmall, isNarrow]);

  const onShare = async () => {
    try {
      await Share.share({ message: `${tip.title}\n\n${tip.text}` });
    } catch {}
  };

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={[styles.header, { paddingTop: layout.headerTop }]}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()} style={styles.headerLeft}>
          <Text style={[styles.close, { fontSize: isTiny ? 24 : 26 }]}>×</Text>
        </Pressable>

        <Text style={[styles.headerMid, { fontSize: isTiny ? 12 : 13 }]} numberOfLines={1}>
          ADVICE
        </Text>

        <View style={{ width: 34 }} />
      </View>

      <View style={[styles.center, { paddingBottom: insets.bottom + (isTiny ? 10 : 16) }]}>
        <ImageBackground
          source={panel}
          resizeMode="stretch"
          style={[
            styles.panel,
            {
              width: layout.panelW,
              paddingHorizontal: layout.padH,
              paddingTop: layout.padTop,
              paddingBottom: layout.padBottom,
              borderRadius: isTiny ? 18 : 22,
            },
          ]}
        >
          <Text
            style={[
              styles.title,
              {
                fontSize: layout.titleSize,
                textAlign: 'center',
                alignSelf: 'center',
              },
            ]}
            numberOfLines={3}
          >
            {tip.title}
          </Text>
          <View style={{ flex: 1, marginTop: isTiny ? 10 : 12 }}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: isTiny ? 10 : 14 }}
              bounces={Platform.OS === 'ios'}
              overScrollMode="never"
            >
              <Text style={[styles.text, { fontSize: layout.textSize, lineHeight: layout.lineH, textAlign: 'left' }]}>
                {tip.text}
              </Text>

              <View style={{ height: 12 }} />

              <Btn title="Share" onPress={onShare} w={layout.btnW} h={layout.btnH} fontSize={layout.btnFont} />

              <View style={{ height: 12 }} />

              <Image source={man} resizeMode="contain" style={[styles.man, { height: layout.manH }]} />

              <View style={{ height: 6 }} />
            </ScrollView>
          </View>
        </ImageBackground>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },

  header: {
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { width: 34 },
  close: { color: '#fff', fontWeight: '700' },
  headerMid: { color: '#fff', fontWeight: '900', letterSpacing: 0.6 },

  center: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
  },

  panel: {
    marginTop: 10,
    overflow: 'hidden',
    flex: 1,
    maxHeight: '100%',
  },

  title: {
    color: '#1B1B1B',
    fontWeight: '900',
  },

  text: {
    marginTop: 2,
    color: 'rgba(27,27,27,0.85)',
    fontWeight: '700',
  },

  man: {
    width: '100%',
  },

  btn: { alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.2 },
});
