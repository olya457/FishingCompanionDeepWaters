import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  useWindowDimensions,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
const bg = require('../assets/bg_loader.png');
const logo = require('../assets/logo.png');
const panel = require('../assets/onb_panel.png');
const btnBg = require('../assets/onb_button_bg.png');

export default function AboutAppScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 760;

  const sizes = useMemo(() => {
    const contentTop = insets.top + (isTiny ? 10 : 16);
    const contentBottom = insets.bottom + (isTiny ? 18 : 24);

    const titleSize = isTiny ? 18 : 20;
    const closeSize = isTiny ? 26 : 28;

    const logoSize = isTiny ? 112 : isSmall ? 128 : 140;
    const logoRadius = isTiny ? 24 : 28;

    const panelW = Math.min(420, width - (isTiny ? 28 : 40));
    const panelH = isTiny ? 290 : isSmall ? 320 : 340;

    const textSize = isTiny ? 14 : 15;
    const textLine = isTiny ? 20 : 22;

    const btnW = Math.min(260, Math.round(width * 0.64));
    const btnH = isTiny ? 52 : 58;

    const headerBottom = isTiny ? 12 : 18;
    const logoBottom = isTiny ? 14 : 18;
    const btnTop = isTiny ? 16 : 22;

    return {
      contentTop,
      contentBottom,
      titleSize,
      closeSize,
      logoSize,
      logoRadius,
      panelW,
      panelH,
      textSize,
      textLine,
      btnW,
      btnH,
      headerBottom,
      logoBottom,
      btnTop,
    };
  }, [height, width, insets.top, insets.bottom, isTiny, isSmall]);

  const onShare = async () => {
    try {
      await Share.share({
        message:
          'Fishing Companion Deep Waters — a calm space for fisherman Martin.\n\n' +
          'Daily fish, notes, places on the map, and quiet tips.\n' +
          'Works without registration.\n\n' +
          'Try it!',
      });
    } catch {
    }
  };

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: sizes.contentTop, paddingBottom: sizes.contentBottom },
        ]}
      >
 
        <View style={[styles.header, { marginBottom: sizes.headerBottom }]}>
          <View style={styles.headerSide}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
              <Text style={[styles.close, { fontSize: sizes.closeSize }]}>×</Text>
            </Pressable>
          </View>

          <Text style={[styles.title, { fontSize: sizes.titleSize }]}>
            ABOUT THE APP
          </Text>

          <View style={styles.headerSide} />
        </View>

 
        <Image
          source={logo}
          resizeMode="cover"
          style={[
            styles.logo,
            {
              width: sizes.logoSize,
              height: sizes.logoSize,
              borderRadius: sizes.logoRadius,
              marginBottom: sizes.logoBottom,
            },
          ]}
        />

        <ImageBackground
          source={panel}
          resizeMode="stretch"
          style={[styles.panel, { width: sizes.panelW, height: sizes.panelH }]}
        >
          <Text
            style={[
              styles.text,
              { fontSize: sizes.textSize, lineHeight: sizes.textLine },
            ]}
          >
            Fishing Companion Deep Waters is a calm space for fisherman Martin.
            {'\n\n'}
            Here you catch daily fish, save thoughts, mark places near the water
            and read stories and tips from the fishing life.
            {'\n\n'}
            Everything works without registration and the Internet — just you,
            the water and your rhythm.
          </Text>
        </ImageBackground>

   
        <Pressable style={{ marginTop: sizes.btnTop }} onPress={onShare}>
          <ImageBackground
            source={btnBg}
            resizeMode="stretch"
            style={[styles.btn, { width: sizes.btnW, height: sizes.btnH }]}
          >
            <Text style={styles.btnText}>Share</Text>
          </ImageBackground>
        </Pressable>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },

  content: {
    alignItems: 'center',
    paddingHorizontal: 18,
  },

  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerSide: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },

  close: {
    color: '#fff',
    fontWeight: '600',
    marginTop: -2,
  },

  title: {
    color: '#fff',
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },

  logo: {
    overflow: 'hidden',
  },

  panel: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    justifyContent: 'center',
  },

  text: {
    color: '#1B1B1B',
    fontWeight: '600',
    textAlign: 'left',
  },

  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  btnText: {
    color: '#1B1B1B',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});
