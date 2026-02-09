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
const btnBg = require('../assets/onb_button_bg.png');

const storyImg1 = require('../assets/story_1.png');
const storyImg2 = require('../assets/story_2.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Story'>;

const STORIES = {
  story1: {
    title: 'Silence before dawn',
    img: storyImg1,
    text:
      `There is a moment that every fisherman knows, but almost no one can explain it. ` +
      `It is a few minutes before dawn, when the water is still dark, the sky is just starting to lighten, ` +
      `and there is absolute silence around. At this time, it seems that the world has stopped and is waiting ` +
      `for the first movement.\n\n` +
      `It is then that fishing ceases to be a business and becomes a state. It does not matter whether there will be a catch or not — ` +
      `this moment is already worth the journey to the water.\n\n` +
      `Those who have fished at such moments know: it is not about the fish, it is about the feeling of presence.`,
  },
  story2: {
    title: 'A day without a bite',
    img: storyImg2,
    text:
      `Sometimes there are days when the water is silent. No bite, no movement, no hint of a catch. ` +
      `At first it is annoying, then it makes you change your tackle, place, approach.\n\n` +
      `And then you understand: not every trip to the water has to be productive. Some days are needed to learn to wait, watch, ` +
      `and take your time.\n\n` +
      `It is these days that are often remembered more strongly than trophy days. They teach you to accept the silence and not demand more from the water than it is willing to give.`,
  },
} as const;

type StoryId = keyof typeof STORIES;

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

export default function StoryScreen({ navigation, route }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 780;
  const isNarrow = width < 360;

  const storyId = route.params?.storyId as StoryId;
  const s = STORIES[storyId] ?? STORIES.story1;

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

  const layout = useMemo(() => {
    const panelW = Math.min(430, width - (isNarrow ? 24 : 36));

    const padH = isTiny ? 12 : 16;
    const padTop = isTiny ? 12 : 16;
    const padBottom = isTiny ? 12 : 14;

    const titleSize = isTiny ? 14 : isSmall ? 15 : 16;

    const photoH = Math.round(Math.max(140, Math.min(190, height * (isTiny ? 0.22 : 0.26))));

    const textSize = isTiny ? 12.5 : 13;
    const lineH = isTiny ? 17 : 18;

    const btnW = isNarrow ? 160 : 170;
    const btnH = isTiny ? 40 : 44;
    const btnFont = isTiny ? 12.5 : 13;

    const headerTop = insets.top + (isTiny ? 8 : 14);

    return {
      panelW,
      padH,
      padTop,
      padBottom,
      titleSize,
      photoH,
      textSize,
      lineH,
      btnW,
      btnH,
      btnFont,
      headerTop,
    };
  }, [width, height, insets.top, isTiny, isSmall, isNarrow]);

  const onShare = async () => {
    try {
      await Share.share({ message: `${s.title}\n\n${s.text}` });
    } catch {}
  };

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={[styles.header, { paddingTop: layout.headerTop }]}>
        <Pressable hitSlop={12} onPress={() => navigation.goBack()} style={styles.headerLeft}>
          <Text style={[styles.close, { fontSize: isTiny ? 24 : 26 }]}>×</Text>
        </Pressable>

        <Text style={[styles.headerMid, { fontSize: isTiny ? 12 : 13 }]} numberOfLines={1}>
          STORY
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
                marginTop: 5,
                marginBottom: 10,
              },
            ]}
            numberOfLines={2}
          >
            {s.title}
          </Text>

          <Image
            source={s.img}
            resizeMode="cover"
            style={[
              styles.photo,
              {
                height: layout.photoH,
                borderRadius: isTiny ? 14 : 16,
              },
            ]}
          />

          <View style={{ flex: 1, marginTop: isTiny ? 10 : 12 }}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: isTiny ? 10 : 14 }}
              bounces={Platform.OS === 'ios'}
              overScrollMode="never"
            >
              <Text style={[styles.text, { fontSize: layout.textSize, lineHeight: layout.lineH }]}>
                {s.text}
              </Text>
            </ScrollView>
          </View>

          <View style={{ marginTop: (isTiny ? 8 : 10) - 10 }}>
            <Btn title="Share story" onPress={onShare} w={layout.btnW} h={layout.btnH} fontSize={layout.btnFont} />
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

  photo: {
    width: '100%',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },

  text: {
    color: 'rgba(27,27,27,0.85)',
    fontWeight: '700',
  },

  btn: { alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.2 },
});
