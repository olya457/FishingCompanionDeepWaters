import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  useWindowDimensions,
  ScrollView,
  ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;
const bg = require('../assets/bg_loader.png');
const logo = require('../assets/logo.png');
const btnContainer = require('../assets/onb_button_bg.png');
const panel = require('../assets/onb_panel.png');

const FISH = [
  require('../assets/fish_1.png'),
  require('../assets/fish_2.png'),
  require('../assets/fish_3.png'),
] as const;

type FishKind = 0 | 1 | 2;

const KEY_DAY = 'daily_arcade_day';
const KEY_FISH = 'daily_arcade_fish_kind';

const KEY_CATCH_DAY = 'daily_arcade_catch_day';
const KEY_CATCH_COUNT = 'daily_arcade_catch_count';

const MAX_POINTS = 15;

function todayKeyLocal(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function randInt(min: number, max: number) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

function Btn({
  title,
  width,
  height,
  onPress,
}: {
  title: string;
  width: number;
  height: number;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.btnPress}>
      <ImageBackground source={btnContainer} resizeMode="stretch" style={[styles.btnBg, { width, height }]}>
        <Text style={styles.btnText}>{title}</Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 760;

  const topPad = insets.top + (isTiny ? 10 : 16);
  const bottomPad = insets.bottom + 22;

  const aboutW = Math.min(230, Math.round(width * 0.52));
  const aboutH = isTiny ? 54 : 58;

  const listBtnW = Math.min(330, width - 70);
  const listBtnH = isTiny ? 58 : 62;

  const panelW = Math.min(420, width - 40);
  const panelH = isTiny ? 270 : isSmall ? 300 : 320;

  const startW = Math.min(240, Math.round(panelW * 0.62));
  const startH = isTiny ? 54 : 58;

  const fishW = isTiny ? 98 : 110;
  const fishH = isTiny ? 62 : 70;

  const [roundProgress, setRoundProgress] = useState<number>(0); 
  const [dailyFish, setDailyFish] = useState<FishKind>(0);

  const fishSource: ImageSourcePropType = useMemo(() => FISH[dailyFish], [dailyFish]);

  const loadDailyFish = useCallback(async () => {
    try {
      const today = todayKeyLocal();
      const savedDay = await AsyncStorage.getItem(KEY_DAY);
      const savedFish = await AsyncStorage.getItem(KEY_FISH);

      if (savedDay === today && savedFish != null) {
        const k = Number(savedFish);
        if (k === 0 || k === 1 || k === 2) {
          setDailyFish(k as FishKind);
          return;
        }
      }

      const pick = randInt(0, 2) as FishKind;
      await AsyncStorage.multiSet([
        [KEY_DAY, today],
        [KEY_FISH, String(pick)],
      ]);
      setDailyFish(pick);
    } catch {
      setDailyFish(0);
    }
  }, []);

  const loadRoundProgressFromDailyTotal = useCallback(async () => {
    try {
      const today = todayKeyLocal();
      const savedDay = await AsyncStorage.getItem(KEY_CATCH_DAY);
      const savedCountStr = await AsyncStorage.getItem(KEY_CATCH_COUNT);
      const total = savedCountStr ? Number(savedCountStr) : 0;

      if (savedDay === today && Number.isFinite(total)) {
        const safeTotal = Math.max(0, total);
        const progress = safeTotal % MAX_POINTS; 
        setRoundProgress(progress);
      } else {
        await AsyncStorage.multiSet([
          [KEY_CATCH_DAY, today],
          [KEY_CATCH_COUNT, '0'],
        ]);
        setRoundProgress(0);
      }
    } catch {
      setRoundProgress(0);
    }
  }, []);

  const loadAll = useCallback(async () => {
    await Promise.all([loadDailyFish(), loadRoundProgressFromDailyTotal()]);
  }, [loadDailyFish, loadRoundProgressFromDailyTotal]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useFocusEffect(
    useCallback(() => {
      loadAll(); 
    }, [loadAll])
  );

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topPad, paddingBottom: bottomPad },
        ]}
      >
        <View style={styles.topRow}>
          <Image
            source={logo}
            resizeMode="cover"
            style={[
              styles.logo,
              {
                width: isTiny ? 92 : 106,
                height: isTiny ? 92 : 106,
                borderRadius: 22,
              },
            ]}
          />

          <Btn title="ABOUT THE APP" width={aboutW} height={aboutH} onPress={() => navigation.navigate('AboutApp')} />
        </View>

        <ImageBackground
          source={panel}
          resizeMode="stretch"
          style={[styles.panel, { width: panelW, height: panelH, marginTop: isTiny ? 18 : 22 }]}
        >
          <Text style={[styles.panelTitle, { fontSize: isTiny ? 18 : 20 }]}>
            DAILY ARCADE
          </Text>

          <View style={styles.fishRow}>
            <View style={styles.fishBox}>
              <Image source={fishSource} resizeMode="contain" style={{ width: fishW, height: fishH }} />
            </View>

            <Text style={[styles.progress, { fontSize: isTiny ? 18 : 20 }]}>
              {roundProgress}/{MAX_POINTS}
            </Text>
          </View>

          <Btn
            title="START CATCH"
            width={startW}
            height={startH}
            onPress={() => navigation.navigate('DailyArcade')}
          />
        </ImageBackground>

        <View style={[styles.bottomBtns, { marginTop: isTiny ? 18 : 22, gap: isTiny ? 14 : 16 }]}>
          <Btn
            title="Fisherman's slang"
            width={listBtnW}
            height={listBtnH}
            onPress={() => navigation.navigate('FishermanSlang')}
          />
          <Btn
            title="Fish market"
            width={listBtnW}
            height={listBtnH}
            onPress={() => navigation.navigate('FishMarket')}
          />
          <Btn
            title="Thoughts"
            width={listBtnW}
            height={listBtnH}
            onPress={() => navigation.navigate('Thoughts')}
          />
        </View>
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

  topRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },

  logo: { overflow: 'hidden' },

  btnPress: { alignSelf: 'center' },

  btnBg: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  btnText: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.4,
    textAlign: 'center',
    fontSize: 15,
  },

  panel: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 18,
    paddingHorizontal: 18,
  },

  panelTitle: {
    color: '#1B1B1B',
    fontWeight: '900',
    letterSpacing: 0.6,
  },

  fishRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },

  fishBox: {
    width: 150,
    height: 80,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  progress: {
    color: '#1B1B1B',
    fontWeight: '900',
  },

  bottomBtns: {
    alignItems: 'center',
  },
});
