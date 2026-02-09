import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  ScrollView,
  useWindowDimensions,
  Animated,
  Easing,
  Modal,
  Share,
  BackHandler,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

import { getWallet, spendFish, type Wallet } from '../storage/fishWallet';

const bg = require('../assets/bg_loader.png');
const panel = require('../assets/onb_panel.png');
const btnBg = require('../assets/onb_button_bg.png');

const fish1 = require('../assets/fish_1.png'); 
const fish2 = require('../assets/fish_2.png'); 
const fish3 = require('../assets/fish_3.png'); 

const storyImg1 = require('../assets/story_1.png');
const storyImg2 = require('../assets/story_2.png');

const w1 = require('../assets/wallpaper_1.png');
const w2 = require('../assets/wallpaper_2.png');
const w3 = require('../assets/wallpaper_3.png');
const w4 = require('../assets/wallpaper_4.png');
const w5 = require('../assets/wallpaper_5.png');

type Props = NativeStackScreenProps<RootStackParamList, 'FishMarket'>;

type TabKey = 'wallpapers' | 'advice' | 'stories';

const COST = 15;

type StoryId = 'story1' | 'story2';
type TipId = 'tip1' | 'tip2' | 'tip3' | 'tip4' | 'tip5';
type WallpaperId = 'w1' | 'w2' | 'w3' | 'w4' | 'w5';

const KEY_UNLOCK_WALLPAPERS = 'unlock_wallpapers_v2';
const KEY_UNLOCK_STORIES = 'unlock_stories_v2';
const KEY_UNLOCK_TIPS = 'unlock_tips_v2';

const OLD_KEY_UNLOCK_WALLPAPERS = 'unlock_wallpapers';
const OLD_KEY_UNLOCK_STORIES = 'unlock_stories';
const OLD_KEY_UNLOCK_TIPS = 'unlock_tips';

function clampBoolRecord<T extends string>(obj: any, keys: readonly T[]) {
  const out = {} as Record<T, boolean>;
  keys.forEach((k) => (out[k] = obj?.[k] === true));
  return out;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const s = await AsyncStorage.getItem(key);
    if (!s) return fallback;
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, v: T) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(v));
  } catch {}
}

function BtnTab({
  title,
  active,
  onPress,
  width,
  height,
}: {
  title: string;
  active: boolean;
  onPress: () => void;
  width: number;
  height: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      android_ripple={{ color: 'rgba(0,0,0,0.10)' }}
      style={{ alignSelf: 'center' }}
    >
      <ImageBackground
        source={btnBg}
        resizeMode="stretch"
        style={[
          styles.tabBtn,
          {
            width,
            height,
            opacity: active ? 1 : 0.65,
            transform: [{ scale: active ? 1 : 0.985 }],
          },
        ]}
      >
        <Text style={[styles.tabBtnText, { opacity: active ? 1 : 0.75 }]} numberOfLines={1}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

function Btn({
  title,
  onPress,
  disabled,
  w,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  w?: number;
}) {
  return (
    <Pressable onPress={onPress} disabled={!!disabled} style={{ alignSelf: 'flex-start' }}>
      <ImageBackground
        source={btnBg}
        resizeMode="stretch"
        style={[styles.btn, { width: w ?? 140, opacity: disabled ? 0.55 : 1 }]}
      >
        <Text style={styles.btnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.9}>
          {title}
        </Text>
      </ImageBackground>
    </Pressable>
  );
}

function CostLine({ fishImg, cost }: { fishImg: any; cost: number }) {
  return (
    <View style={styles.costRow}>
      <Image source={fishImg} resizeMode="contain" style={styles.costFish} />
      <Text style={styles.costText}>{cost}</Text>
    </View>
  );
}

export default function FishMarketScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;

  const sizes = useMemo(() => {
    const top = insets.top + (isTiny ? 10 : 16);
    const bottom = insets.bottom + (isTiny ? 10 : 16);

    const panelW = Math.min(460, width - (isTiny ? 22 : 28));
    const panelPad = isTiny ? 14 : 16;

    const headerH = isTiny ? 52 : 56;
    const reserved = top + bottom + headerH + (isTiny ? 14 : 18);
    const panelH = Math.max(isTiny ? 400 : 420, Math.min(780, height - reserved));

    const cardW = panelW - panelPad * 2;

    const thumbW = isTiny ? 88 : 102;
    const thumbH = isTiny ? 132 : 152;

    const wallpaperRowH = isTiny ? 188 : 198;

    const titleFont = isTiny ? 15 : 17;
    const subFont = isTiny ? 12 : 13;

    const headerFont = isTiny ? 18 : 20;

    const tabH = isTiny ? 44 : 48;
    const tabW = Math.min(150, Math.round((panelW - panelPad * 2 - 18) / 2));
    const tabWideW = Math.min(panelW - panelPad * 2, tabW * 2 + 10);

    const panelTopPad = isTiny ? 14 : 16;

    const modalW = Math.min(440, width - 36);
    const modalImgH = Math.max(220, Math.min(isTiny ? 340 : 420, height - (isTiny ? 320 : 340)));

    return {
      top,
      bottom,
      panelW,
      panelH,
      panelPad,
      cardW,
      thumbW,
      thumbH,
      wallpaperRowH,
      titleFont,
      subFont,
      headerFont,
      tabW,
      tabH,
      tabWideW,
      headerH,
      panelTopPad,
      modalW,
      modalImgH,
    };
  }, [insets.top, insets.bottom, width, height, isTiny]);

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

  const [tab, setTab] = useState<TabKey>('wallpapers');
  const [wallet, setWalletState] = useState<Wallet>({ f0: 0, f1: 0, f2: 0 });

  const [unlockWallpapers, setUnlockWallpapers] = useState<Record<WallpaperId, boolean>>({
    w1: false,
    w2: false,
    w3: false,
    w4: false,
    w5: false,
  });

  const [unlockStories, setUnlockStories] = useState<Record<StoryId, boolean>>({
    story1: false,
    story2: false,
  });

  const [unlockTips, setUnlockTips] = useState<Record<TipId, boolean>>({
    tip1: false,
    tip2: false,
    tip3: false,
    tip4: false,
    tip5: false,
  });

  const [preview, setPreview] = useState<{ id: WallpaperId; img: any } | null>(null);

  const panelIn = useRef(new Animated.Value(0)).current;
  const listIn = useRef(new Animated.Value(0)).current;

  const runEnter = useCallback(() => {
    panelIn.setValue(0);
    listIn.setValue(0);

    Animated.parallel([
      Animated.timing(panelIn, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(listIn, {
        toValue: 1,
        duration: 240,
        delay: 90,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [panelIn, listIn]);

  const migrateIfNeeded = useCallback(async () => {
    try {
      const [v2w, v2s, v2t] = await Promise.all([
        AsyncStorage.getItem(KEY_UNLOCK_WALLPAPERS),
        AsyncStorage.getItem(KEY_UNLOCK_STORIES),
        AsyncStorage.getItem(KEY_UNLOCK_TIPS),
      ]);

      if (v2w || v2s || v2t) return;

      const [oldW, oldS, oldT] = await Promise.all([
        AsyncStorage.getItem(OLD_KEY_UNLOCK_WALLPAPERS),
        AsyncStorage.getItem(OLD_KEY_UNLOCK_STORIES),
        AsyncStorage.getItem(OLD_KEY_UNLOCK_TIPS),
      ]);

      const didHaveOld = !!(oldW || oldS || oldT);
      if (!didHaveOld) return;

      if (oldW) await AsyncStorage.setItem(KEY_UNLOCK_WALLPAPERS, oldW);
      if (oldS) await AsyncStorage.setItem(KEY_UNLOCK_STORIES, oldS);
      if (oldT) await AsyncStorage.setItem(KEY_UNLOCK_TIPS, oldT);
    } catch {}
  }, []);

  const loadAll = useCallback(async () => {
    await migrateIfNeeded();

    const w = await getWallet();
    setWalletState(w);

    const [uwRaw, usRaw, utRaw] = await Promise.all([
      readJson(KEY_UNLOCK_WALLPAPERS, {}),
      readJson(KEY_UNLOCK_STORIES, {}),
      readJson(KEY_UNLOCK_TIPS, {}),
    ]);

    setUnlockWallpapers(clampBoolRecord<WallpaperId>(uwRaw, ['w1', 'w2', 'w3', 'w4', 'w5'] as const));
    setUnlockStories(clampBoolRecord<StoryId>(usRaw, ['story1', 'story2'] as const));
    setUnlockTips(clampBoolRecord<TipId>(utRaw, ['tip1', 'tip2', 'tip3', 'tip4', 'tip5'] as const));
  }, [migrateIfNeeded]);

  const persistUnlock = useCallback(
    async (
      kind: 'wallpapers' | 'stories' | 'tips',
      next: Record<string, boolean>
    ) => {
      const key =
        kind === 'wallpapers' ? KEY_UNLOCK_WALLPAPERS : kind === 'stories' ? KEY_UNLOCK_STORIES : KEY_UNLOCK_TIPS;

      await writeJson(key, next);
    },
    []
  );

  useEffect(() => {
    loadAll();
    runEnter();
  }, [loadAll, runEnter]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
      return;
    }, [loadAll])
  );

  useEffect(() => {
    runEnter();
  }, [tab, runEnter]);

  const wallpapers = useMemo(
    () => [
      { id: 'w1' as const, title: 'Wallpaper 1', img: w1 },
      { id: 'w2' as const, title: 'Wallpaper 2', img: w2 },
      { id: 'w3' as const, title: 'Wallpaper 3', img: w3 },
      { id: 'w4' as const, title: 'Wallpaper 4', img: w4 },
      { id: 'w5' as const, title: 'Wallpaper 5', img: w5 },
    ],
    []
  );

  const stories = useMemo(
    () => [
      { id: 'story1' as const, title: 'Silence before dawn', img: storyImg1 },
      { id: 'story2' as const, title: 'A day without a bite', img: storyImg2 },
    ],
    []
  );

  const tips = useMemo(
    () => [
      { id: 'tip1' as const, title: `Don’t start with long casts` },
      { id: 'tip2' as const, title: `Change the rhythm, not just the tackle` },
      { id: 'tip3' as const, title: `Watch the water, not just the float` },
      { id: 'tip4' as const, title: `Don’t ignore pauses` },
      { id: 'tip5' as const, title: `Record not only the catch` },
    ],
    []
  );

  const closeOnlyByX = useCallback(() => navigation.goBack(), [navigation]);

  const doExchangeWallpaper = useCallback(
    async (id: WallpaperId, img: any) => {
      if (unlockWallpapers[id]) {
        setPreview({ id, img });
        return;
      }

      const ok = await spendFish(1, COST); 
      if (!ok) return;

      const nextUnlock: Record<WallpaperId, boolean> = { ...unlockWallpapers, [id]: true };
      setUnlockWallpapers(nextUnlock);
      await persistUnlock('wallpapers', nextUnlock);
      const nextWallet = await getWallet();
      setWalletState(nextWallet);

      setPreview({ id, img });
    },
    [unlockWallpapers, persistUnlock]
  );

  const doExchangeStory = useCallback(
    async (id: StoryId) => {
      if (unlockStories[id]) {
        navigation.navigate('Story', { storyId: id });
        return;
      }

      const ok = await spendFish(2, COST); 
      if (!ok) return;

      const nextUnlock: Record<StoryId, boolean> = { ...unlockStories, [id]: true };

      setUnlockStories(nextUnlock);
      await persistUnlock('stories', nextUnlock);

      const nextWallet = await getWallet();
      setWalletState(nextWallet);

      navigation.navigate('Story', { storyId: id });
    },
    [unlockStories, navigation, persistUnlock]
  );

  const doExchangeTip = useCallback(
    async (id: TipId) => {
      if (unlockTips[id]) {
        navigation.navigate('Advice', { tipId: id });
        return;
      }

      const ok = await spendFish(0, COST); 
      if (!ok) return;

      const nextUnlock: Record<TipId, boolean> = { ...unlockTips, [id]: true };

      setUnlockTips(nextUnlock);
      await persistUnlock('tips', nextUnlock);

      const nextWallet = await getWallet();
      setWalletState(nextWallet);

      navigation.navigate('Advice', { tipId: id });
    },
    [unlockTips, navigation, persistUnlock]
  );

  const onShareWallpaper = useCallback(async () => {
    try {
      await Share.share({ message: 'Wallpaper unlocked in Fish Market' });
    } catch {}
  }, []);

  const canBuyWall = wallet.f1 >= COST;
  const canBuyTip = wallet.f0 >= COST;
  const canBuyStory = wallet.f2 >= COST;

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <View style={[styles.header, { paddingTop: sizes.top, minHeight: sizes.headerH }]}>
        <Pressable hitSlop={12} onPress={closeOnlyByX} style={styles.headerLeft}>
          <Text style={styles.close}>×</Text>
          <Text style={[styles.headerTitle, { fontSize: sizes.headerFont }]} numberOfLines={1}>
            FISH MARKET
          </Text>
        </Pressable>

        <View style={styles.badgeRight}>
          <Text style={styles.badgeText}>{wallet.f0 + wallet.f1 + wallet.f2}</Text>
        </View>
      </View>

      <View style={{ flex: 1, alignItems: 'center', paddingBottom: sizes.bottom }}>
        <Animated.View
          style={{
            width: sizes.panelW,
            height: sizes.panelH,
            opacity: panelIn,
            transform: [
              { translateY: panelIn.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
              { scale: panelIn.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) },
            ],
          }}
        >
          <ImageBackground
            source={panel}
            resizeMode="stretch"
            style={[
              styles.panel,
              {
                height: sizes.panelH,
                paddingHorizontal: sizes.panelPad,
                paddingBottom: sizes.panelPad,
                paddingTop: sizes.panelTopPad,
              },
            ]}
          >
            <View style={[styles.fishRow, { paddingVertical: isTiny ? 9 : 10 }]}>
              <View style={styles.fishCell}>
                <Image source={fish1} resizeMode="contain" style={[styles.fishIcon, { width: isTiny ? 42 : 44 }]} />
                <Text style={[styles.fishCount, { fontSize: isTiny ? 16 : 18 }]}>{wallet.f0}</Text>
              </View>
              <View style={styles.fishCell}>
                <Image source={fish2} resizeMode="contain" style={[styles.fishIcon, { width: isTiny ? 42 : 44 }]} />
                <Text style={[styles.fishCount, { fontSize: isTiny ? 16 : 18 }]}>{wallet.f1}</Text>
              </View>
              <View style={styles.fishCell}>
                <Image source={fish3} resizeMode="contain" style={[styles.fishIcon, { width: isTiny ? 42 : 44 }]} />
                <Text style={[styles.fishCount, { fontSize: isTiny ? 16 : 18 }]}>{wallet.f2}</Text>
              </View>
            </View>

            <View style={styles.tabsRow}>
              <BtnTab
                title="Market"
                active={tab === 'wallpapers'}
                onPress={() => setTab('wallpapers')}
                width={sizes.tabW}
                height={sizes.tabH}
              />
              <BtnTab
                title="Advice"
                active={tab === 'advice'}
                onPress={() => setTab('advice')}
                width={sizes.tabW}
                height={sizes.tabH}
              />
            </View>

            <View style={[styles.tabsRow, { marginTop: 10, justifyContent: 'center' }]}>
              <BtnTab
                title="Story"
                active={tab === 'stories'}
                onPress={() => setTab('stories')}
                width={sizes.tabWideW}
                height={sizes.tabH}
              />
            </View>

            <Animated.View
              style={{
                flex: 1,
                opacity: listIn,
                transform: [{ translateY: listIn.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
              }}
            >
              <Text style={[styles.tabIndicator, { marginTop: isTiny ? 8 : 10 }]}>
                {tab === 'wallpapers' ? 'MARKET' : tab === 'advice' ? 'ADVICE' : 'STORY'}
              </Text>

              <ScrollView
                style={{ flex: 1 }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingTop: 10, paddingBottom: 16 }}
              >
                {tab === 'wallpapers' ? (
                  wallpapers.map((it) => {
                    const unlocked = !!unlockWallpapers[it.id];

                    return (
                      <View
                        key={it.id}
                        style={[
                          styles.wallpaperRow,
                          { width: sizes.cardW, minHeight: sizes.wallpaperRowH, paddingVertical: isTiny ? 10 : 12 },
                        ]}
                      >
                        <View style={{ flex: 1, paddingRight: 12 }}>
                          <Text style={[styles.rowTitle, { fontSize: sizes.titleFont }]}>{it.title}</Text>

                          <View style={{ height: 10 }} />

                          <Text style={[styles.rowSub, { fontSize: sizes.subFont }]}>
                            {unlocked ? 'Unlocked' : 'To exchange for:'}
                          </Text>

                          <View style={{ height: 8 }} />
                          <CostLine fishImg={fish2} cost={COST} />
                          <View style={{ height: 10 }} />

                          {unlocked ? (
                            <Btn title="OPEN" onPress={() => setPreview({ id: it.id, img: it.img })} w={140} />
                          ) : (
                            <Btn
                              title="Exchange"
                              onPress={() => doExchangeWallpaper(it.id, it.img)}
                              disabled={!canBuyWall}
                              w={140}
                            />
                          )}

                          {!canBuyWall && !unlocked ? <Text style={styles.noFunds}>Not enough fish</Text> : null}
                        </View>

                        <Pressable
                          onPress={() => {
                            if (unlocked) setPreview({ id: it.id, img: it.img });
                          }}
                          style={[
                            styles.thumb,
                            { width: sizes.thumbW, height: sizes.thumbH, opacity: unlocked ? 1 : 0.88 },
                          ]}
                        >
                          <Image source={it.img} resizeMode="cover" style={styles.thumbImg} />
                        </Pressable>
                      </View>
                    );
                  })
                ) : tab === 'advice' ? (
                  <View style={[styles.sectionCard, { width: sizes.cardW }]}>
                    {tips.map((t) => {
                      const unlocked = !!unlockTips[t.id];

                      return (
                        <View key={t.id} style={styles.smallRow}>
                          <View style={{ flex: 1, paddingRight: 10 }}>
                            <Text style={[styles.smallTitle, { fontSize: isTiny ? 12 : 13 }]} numberOfLines={2}>
                              {t.title}
                            </Text>
                            <View style={{ height: 8 }} />
                            <CostLine fishImg={fish1} cost={COST} />
                          </View>

                          <Btn
                            title={unlocked ? 'Open' : 'Exchange'}
                            onPress={() => doExchangeTip(t.id)}
                            disabled={!unlocked && !canBuyTip}
                            w={120}
                          />
                        </View>
                      );
                    })}
                    {!canBuyTip ? <Text style={styles.noFunds}>Not enough fish</Text> : null}
                  </View>
                ) : (
                  stories.map((s) => {
                    const unlocked = !!unlockStories[s.id];

                    return (
                      <View key={s.id} style={[styles.storyRow, { width: sizes.cardW }]}>
                        <View style={{ flex: 1, paddingRight: 12 }}>
                          <Text style={[styles.rowTitle, { fontSize: sizes.titleFont }]}>{s.title}</Text>

                          <View style={{ height: 10 }} />
                          <CostLine fishImg={fish3} cost={COST} />
                          <View style={{ height: 10 }} />

                          <Btn
                            title={unlocked ? 'Open' : 'Exchange'}
                            onPress={() => doExchangeStory(s.id)}
                            disabled={!unlocked && !canBuyStory}
                            w={140}
                          />

                          {!canBuyStory && !unlocked ? <Text style={styles.noFunds}>Not enough fish</Text> : null}
                        </View>

                        <View style={[styles.thumb, { width: sizes.thumbW, height: sizes.thumbH }]}>
                          <Image source={s.img} resizeMode="cover" style={styles.thumbImg} />
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </Animated.View>
          </ImageBackground>
        </Animated.View>
      </View>

      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <View style={styles.modalBg}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPreview(null)} />

          <View style={[styles.modalCard, { width: sizes.modalW }]}>
            <View style={styles.modalTop}>
              <Text style={styles.modalTitle}>WALLPAPER</Text>
              <Pressable hitSlop={12} onPress={() => setPreview(null)}>
                <Text style={styles.modalClose}>×</Text>
              </Pressable>
            </View>

            <View style={[styles.modalImgWrap, { height: sizes.modalImgH }]}>
              {preview ? <Image source={preview.img} resizeMode="cover" style={styles.modalImg} /> : null}
            </View>

            <View style={styles.modalBtns}>
              <Btn title="Share" onPress={async () => onShareWallpaper()} w={140} />
              <View style={{ width: 10 }} />
              <Btn title="Close" onPress={() => setPreview(null)} w={140} />
            </View>

            <View style={{ height: isTiny ? 2 : 4 }} />
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },

  header: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  close: { color: '#fff', fontSize: 28, fontWeight: '800' },
  headerTitle: { color: '#fff', fontWeight: '900', letterSpacing: 0.7 },

  badgeRight: {
    minWidth: 54,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  badgeText: { color: '#fff', fontWeight: '900', fontSize: 16 },

  panel: {
    flex: 1,
    marginTop: 6,
    paddingBottom: 12,
  },

  fishRow: {
    width: '100%',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 10,
  },
  fishCell: { alignItems: 'center', justifyContent: 'center', width: '30%' },
  fishIcon: { height: 22 },
  fishCount: { marginTop: 4, color: '#1B1B1B', fontWeight: '900' },

  tabsRow: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  tabBtn: { alignItems: 'center', justifyContent: 'center' },
  tabBtnText: { color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.3, fontSize: 16 },

  tabIndicator: {
    alignSelf: 'center',
    marginBottom: 6,
    color: 'rgba(27,27,27,0.55)',
    fontWeight: '900',
    letterSpacing: 1.2,
  },

  wallpaperRow: {
    alignSelf: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 14,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  storyRow: {
    alignSelf: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },

  thumb: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  thumbImg: { width: '100%', height: '100%' },

  rowTitle: { color: '#1B1B1B', fontWeight: '900' },
  rowSub: { color: 'rgba(27,27,27,0.8)', fontWeight: '800' },

  btn: { height: 44, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.2 },

  noFunds: { marginTop: 8, color: 'rgba(27,27,27,0.75)', fontWeight: '800', fontSize: 12 },

  sectionCard: {
    alignSelf: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },

  smallRow: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.42)',
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  smallTitle: { color: '#1B1B1B', fontWeight: '900', lineHeight: 17 },

  costRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  costFish: { width: 24, height: 14 },
  costText: { color: '#1B1B1B', fontWeight: '900', fontSize: 12 },

  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalCard: {
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.92)',
    overflow: 'hidden',
    padding: 14,
  },
  modalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  modalTitle: { color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.6 },
  modalClose: { color: '#1B1B1B', fontSize: 26, fontWeight: '900' },

  modalImgWrap: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  modalImg: { width: '100%', height: '100%' },

  modalBtns: { flexDirection: 'row', justifyContent: 'center', paddingTop: 12 },
});
