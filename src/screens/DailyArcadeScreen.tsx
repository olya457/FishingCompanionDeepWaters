import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  useWindowDimensions,
  Animated,
  Easing,
  Share,
  BackHandler,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const bgIntro = require('../assets/bg_daily_intro.png');
const bgGame = require('../assets/bg_daily_game.png');
const panel = require('../assets/onb_panel.png');
const btnBg = require('../assets/onb_button_bg.png');

const FISH = [
  require('../assets/fish_1.png'),
  require('../assets/fish_2.png'),
  require('../assets/fish_3.png'),
] as const;

type Props = NativeStackScreenProps<RootStackParamList, 'DailyArcade'>;

type ScreenMode = 'intro' | 'play';
type FishKind = 0 | 1 | 2;

type SwimFish = {
  id: string;
  kind: FishKind;
  y: number;
  size: number;
  dir: 1 | -1;
  animX: Animated.Value;
  durationMs: number;
};

type Wallet = { f0: number; f1: number; f2: number };

type Bonus = {
  id: string;
  text: string;
  top: number;
  left: number;
  opacity: Animated.Value;
  translateY: Animated.Value;
};

const KEY_DAY = 'daily_arcade_day';
const KEY_FISH = 'daily_arcade_fish_kind';

const KEY_CATCH_DAY = 'daily_arcade_catch_day';
const KEY_CATCH_COUNT = 'daily_arcade_catch_count';

const KEY_WALLET = 'fish_wallet_v1';

const MAX_POINTS = 15;
const FISH_ON_SCREEN = 5;

const HIT_SLOP = { top: 26, bottom: 26, left: 34, right: 34 };
const TAP_COOLDOWN_MS = 120;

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

function uid() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function pickOtherKind(exclude: FishKind): FishKind {
  const pool: FishKind[] = exclude === 0 ? [1, 2] : exclude === 1 ? [0, 2] : [0, 1];
  return pool[randInt(0, pool.length - 1)] as FishKind;
}

function dirForKind(kind: FishKind): 1 | -1 {
  return kind === 0 ? 1 : -1;
}

const FISH_ASSET_FACES_RIGHT: [boolean, boolean, boolean] = [true, false, false];

function flipForMovement(kind: FishKind, dir: 1 | -1): number {
  const assetFacesRight = FISH_ASSET_FACES_RIGHT[kind];
  const needFaceRight = dir === 1;
  return assetFacesRight === needFaceRight ? 1 : -1;
}

function clampInt(n: number) {
  const x = Number.isFinite(n) ? Math.floor(n) : 0;
  return Math.max(0, x);
}

async function getWallet(): Promise<Wallet> {
  try {
    const s = await AsyncStorage.getItem(KEY_WALLET);
    if (!s) return { f0: 0, f1: 0, f2: 0 };
    const p = JSON.parse(s) as Partial<Wallet>;
    return { f0: clampInt(p.f0 ?? 0), f1: clampInt(p.f1 ?? 0), f2: clampInt(p.f2 ?? 0) };
  } catch {
    return { f0: 0, f1: 0, f2: 0 };
  }
}

async function setWallet(w: Wallet) {
  try {
    await AsyncStorage.setItem(KEY_WALLET, JSON.stringify(w));
  } catch {}
}

async function addFishToWallet(kind: FishKind, delta: number) {
  const d = clampInt(delta);
  if (d <= 0) return;

  const w = await getWallet();
  const next =
    kind === 0 ? { ...w, f0: w.f0 + d } : kind === 1 ? { ...w, f1: w.f1 + d } : { ...w, f2: w.f2 + d };

  await setWallet(next);
}

function Btn({
  title,
  width,
  height,
  onPress,
  disabled,
}: {
  title: string;
  width: number;
  height: number;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!!disabled}>
      <ImageBackground
        source={btnBg}
        resizeMode="stretch"
        style={[styles.btn, { width, height, opacity: disabled ? 0.6 : 1 }]}
      >
        <Text style={styles.btnText}>{title}</Text>
      </ImageBackground>
    </Pressable>
  );
}

export default function DailyArcadeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 760;

  const sizes = useMemo(() => {
    const headerTop = insets.top + (isTiny ? 8 : 14);

    const panelW = Math.min(430, width - (isTiny ? 28 : 40));
    const panelHIntro = (isTiny ? 260 : isSmall ? 285 : 305) + (isTiny ? 22 : 26);

    const startW = Math.min(240, Math.round(width * 0.58));
    const startH = isTiny ? 52 : 58;

    const topBadgeW = Math.min(270, Math.round(width * 0.70));
    const topBadgeH = isTiny ? 50 : 56;

    const fishBig = isTiny ? 88 : 104;

    const hudFont = isTiny ? 16 : 18;
    const titleFont = isTiny ? 18 : 20;

    const walletFont = isTiny ? 12 : 13;

    const introTextFont = isTiny ? 13 : 14;
    const introTextLine = isTiny ? 18 : 19;

    const walletChipPadV = isTiny ? 5 : 6;
    const walletChipPadH = isTiny ? 9 : 10;
    const walletGap = isTiny ? 10 : 12;

    const fishMin = isTiny ? 48 : 56;
    const fishMax = isTiny ? 70 : 84;

    const topClusterGap = isTiny ? 6 : 8;

    return {
      headerTop,
      panelW,
      panelHIntro,
      startW,
      startH,
      topBadgeW,
      topBadgeH,
      fishBig,
      hudFont,
      titleFont,
      walletFont,
      introTextFont,
      introTextLine,
      walletChipPadV,
      walletChipPadH,
      walletGap,
      fishMin,
      fishMax,
      topClusterGap,
    };
  }, [width, height, insets.top, isTiny, isSmall]);

  const [mode, setMode] = useState<ScreenMode>('intro');
  const [dailyFish, setDailyFish] = useState<FishKind>(0);

  const [totalPoints, setTotalPoints] = useState(0);
  const [swimmers, setSwimmers] = useState<SwimFish[]>([]);
  const [wallet, setWalletState] = useState<Wallet>({ f0: 0, f1: 0, f2: 0 });

  const [bonuses, setBonuses] = useState<Bonus[]>([]);

  const dailyFishRef = useRef<FishKind>(0);
  const swimmersRef = useRef<SwimFish[]>([]);
  const totalPointsRef = useRef<number>(0);

  const animRef = useRef<Map<string, Animated.CompositeAnimation>>(new Map());
  const lastTapTsRef = useRef<number>(0);
  const pendingStartRef = useRef<string[]>([]);

  const appearIntro = useRef(new Animated.Value(0)).current;
  const appearPlayTop = useRef(new Animated.Value(0)).current;
  const appearFish = useRef(new Animated.Value(0)).current;

  const runIntroAppear = useCallback(() => {
    appearIntro.setValue(0);
    Animated.timing(appearIntro, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [appearIntro]);

  const runPlayAppear = useCallback(() => {
    appearPlayTop.setValue(0);
    appearFish.setValue(0);

    Animated.parallel([
      Animated.timing(appearPlayTop, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(appearFish, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [appearPlayTop, appearFish]);

  useEffect(() => {
    dailyFishRef.current = dailyFish;
  }, [dailyFish]);

  useEffect(() => {
    swimmersRef.current = swimmers;
  }, [swimmers]);

  useEffect(() => {
    totalPointsRef.current = totalPoints;
  }, [totalPoints]);

  const progress = useMemo(() => {
    const m = totalPoints % MAX_POINTS;
    return m === 0 && totalPoints > 0 ? 0 : m;
  }, [totalPoints]);

  const speedMul = useMemo(() => 1 + Math.min(12, Math.floor(totalPoints / 30)) * 0.12, [totalPoints]);

  const baseDurationMs = useCallback(() => {
    const base = 5200;
    return Math.max(1400, Math.round(base / speedMul));
  }, [speedMul]);

  const pickDuration = useCallback(() => {
    const base = baseDurationMs();
    const r = Math.random();
    if (r < 0.34) return Math.round(base * 1.25 + randInt(-180, 220));
    if (r < 0.72) return Math.round(base * 1.0 + randInt(-160, 200));
    return Math.round(base * 0.72 + randInt(-120, 180));
  }, [baseDurationMs]);

  const gameAreaTop = useMemo(() => {
    const headerBlock = sizes.headerTop + (isTiny ? 72 : 86);
    const hudBlock = mode === 'play' ? (isTiny ? 120 : 132) : (isTiny ? 20 : 26);
    return headerBlock + hudBlock;
  }, [sizes.headerTop, isTiny, mode]);

  const gameAreaBottomPad = insets.bottom + (isTiny ? 18 : 24);

  const stopAll = useCallback(() => {
    animRef.current.forEach((a) => a.stop());
    animRef.current.clear();
  }, []);

  useEffect(() => () => stopAll(), [stopAll]);

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions?.({
        gestureEnabled: false,
        fullScreenGestureEnabled: false,
      });

      let alive = true;

      (async () => {
        const w = await getWallet();
        if (alive) setWalletState(w);
      })();

      if (Platform.OS !== 'android') {
        return () => {
          alive = false;
        };
      }

      const sub = BackHandler.addEventListener('hardwareBackPress', () => true);

      return () => {
        alive = false;
        sub.remove();
      };
    }, [navigation])
  );

  const startXForDir = useCallback(
    (dir: 1 | -1) => (dir === 1 ? -220 - randInt(0, 260) : width + 220 + randInt(0, 260)),
    [width]
  );
  const endXForDir = useCallback((dir: 1 | -1) => (dir === 1 ? width + 220 : -220), [width]);

  const randomY = useCallback(() => {
    const minY = gameAreaTop + 8;
    const maxY = height - gameAreaBottomPad - (isTiny ? 105 : 120);
    const safeMax = Math.max(minY + 10, maxY);
    return randInt(minY, safeMax);
  }, [gameAreaTop, height, gameAreaBottomPad, isTiny]);

  const randomSize = useCallback(() => randInt(sizes.fishMin, sizes.fishMax), [sizes.fishMin, sizes.fishMax]);

  const ensureAtLeastOneTargetSoft = useCallback((list: SwimFish[], target: FishKind) => {
    if (list.length <= 0) return list;
    if (list.some((f) => f.kind === target)) return list;
    const idx = randInt(0, list.length - 1);
    const next = list.map((f, i) => (i === idx ? { ...f, kind: target } : f));
    swimmersRef.current = next;
    return next;
  }, []);

  const animateFishById = useCallback(
    (fishId: string) => {
      const fish = swimmersRef.current.find((f) => f.id === fishId);
      if (!fish) return;

      const prevAnim = animRef.current.get(fish.id);
      if (prevAnim) prevAnim.stop();

      const anim = Animated.timing(fish.animX, {
        toValue: endXForDir(fish.dir),
        duration: fish.durationMs,
        easing: Easing.linear,
        useNativeDriver: true,
      });

      animRef.current.set(fish.id, anim);

      anim.start(({ finished }) => {
        if (!finished) return;

        const oldId = fish.id;
        animRef.current.delete(oldId);

        setSwimmers((prev) => {
          const target = dailyFishRef.current;
          const kind: FishKind = Math.random() < 0.28 ? target : pickOtherKind(target);
          const dir = dirForKind(kind);

          const nf: SwimFish = {
            id: uid(),
            kind,
            dir,
            y: randomY(),
            size: randomSize(),
            animX: new Animated.Value(startXForDir(dir)),
            durationMs: pickDuration(),
          };

          const replaced = prev.map((x) => (x.id === oldId ? nf : x));
          const next = ensureAtLeastOneTargetSoft(replaced, target);

          pendingStartRef.current.push(nf.id);
          swimmersRef.current = next;

          return next;
        });

        requestAnimationFrame(() => {
          const ids = pendingStartRef.current.splice(0, pendingStartRef.current.length);
          ids.forEach((id) => {
            if (!animRef.current.has(id)) animateFishById(id);
          });
          swimmersRef.current.forEach((f) => {
            if (!animRef.current.has(f.id)) animateFishById(f.id);
          });
        });
      });
    },
    [endXForDir, ensureAtLeastOneTargetSoft, pickDuration, randomSize, randomY, startXForDir]
  );

  const buildSwimmers = useCallback(() => {
    stopAll();

    const target = dailyFishRef.current;

    const initial: SwimFish[] = Array.from({ length: FISH_ON_SCREEN }).map((_, i) => {
      const mustTarget = i === 0;
      const kind: FishKind = mustTarget ? target : pickOtherKind(target);
      const dir = dirForKind(kind);

      return {
        id: uid(),
        kind,
        dir,
        y: randomY(),
        size: randomSize(),
        animX: new Animated.Value(startXForDir(dir)),
        durationMs: pickDuration(),
      };
    });

    const fixed = ensureAtLeastOneTargetSoft(initial, target);
    setSwimmers(fixed);
    swimmersRef.current = fixed;

    requestAnimationFrame(() => {
      fixed.forEach((f) => animateFishById(f.id));
    });

    runPlayAppear();
  }, [animateFishById, ensureAtLeastOneTargetSoft, pickDuration, randomSize, randomY, runPlayAppear, startXForDir, stopAll]);

  const addToTotal = useCallback(async (delta: number) => {
    try {
      const day = todayKeyLocal();
      const savedDay = await AsyncStorage.getItem(KEY_CATCH_DAY);

      if (savedDay !== day) {
        await AsyncStorage.multiSet([
          [KEY_CATCH_DAY, day],
          [KEY_CATCH_COUNT, String(delta)],
        ]);
        return delta;
      }

      const countStr = await AsyncStorage.getItem(KEY_CATCH_COUNT);
      const count = countStr ? Number(countStr) : 0;
      const next = Math.max(0, (Number.isFinite(count) ? count : 0) + delta);

      await AsyncStorage.setItem(KEY_CATCH_COUNT, String(next));
      return next;
    } catch {
      return null;
    }
  }, []);

  const loadTodayState = useCallback(async () => {
    let mounted = true;

    const run = async () => {
      try {
        const w = await getWallet();
        if (mounted) setWalletState(w);

        const day = todayKeyLocal();

        const savedDay = await AsyncStorage.getItem(KEY_DAY);
        const savedFish = await AsyncStorage.getItem(KEY_FISH);

        if (savedDay === day && savedFish != null) {
          const k = Number(savedFish);
          if (k === 0 || k === 1 || k === 2) {
            if (mounted) setDailyFish(k as FishKind);
          } else {
            const pick = randInt(0, 2) as FishKind;
            await AsyncStorage.multiSet([
              [KEY_DAY, day],
              [KEY_FISH, String(pick)],
            ]);
            if (mounted) setDailyFish(pick);
          }
        } else {
          const pick = randInt(0, 2) as FishKind;
          await AsyncStorage.multiSet([
            [KEY_DAY, day],
            [KEY_FISH, String(pick)],
          ]);
          if (mounted) setDailyFish(pick);
        }

        const catchDay = await AsyncStorage.getItem(KEY_CATCH_DAY);
        const catchCountStr = await AsyncStorage.getItem(KEY_CATCH_COUNT);
        const catchCount = catchCountStr ? Number(catchCountStr) : 0;

        if (catchDay === day && Number.isFinite(catchCount)) {
          const safe = Math.max(0, catchCount);
          if (mounted) setTotalPoints(safe);
        } else {
          await AsyncStorage.multiSet([
            [KEY_CATCH_DAY, day],
            [KEY_CATCH_COUNT, '0'],
          ]);
          if (mounted) setTotalPoints(0);
        }
      } catch {
        if (mounted) {
          setDailyFish(0);
          setTotalPoints(0);
          setWalletState({ f0: 0, f1: 0, f2: 0 });
        }
      }
    };

    await run();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      await loadTodayState();
      if (alive) runIntroAppear();
    })();
    return () => {
      alive = false;
    };
  }, [loadTodayState, runIntroAppear]);

  const rotatePriorityFishSoft = useCallback(async () => {
    try {
      const day = todayKeyLocal();
      const current = dailyFishRef.current;
      const nextFish = pickOtherKind(current);

      await AsyncStorage.multiSet([
        [KEY_DAY, day],
        [KEY_FISH, String(nextFish)],
      ]);

      setDailyFish(nextFish);
      dailyFishRef.current = nextFish;

      setSwimmers((prev) => ensureAtLeastOneTargetSoft(prev, nextFish));
    } catch {
      setSwimmers((prev) => ensureAtLeastOneTargetSoft(prev, dailyFishRef.current));
    }
  }, [ensureAtLeastOneTargetSoft]);

  const startGame = useCallback(() => {
    setMode('play');
    buildSwimmers();
  }, [buildSwimmers]);

  const showBonus = useCallback(
    (fish: SwimFish, earned: number) => {
      const bId = uid();
      const opacity = new Animated.Value(0);
      const translateY = new Animated.Value(0);

      const left = 0;
      const top = fish.y + (fish.size * 0.15);

      const bonus: Bonus = {
        id: bId,
        text: earned === 2 ? '+2' : '+1',
        top,
        left,
        opacity,
        translateY,
      };

      setBonuses((p) => [...p, bonus]);

      Animated.sequence([
        Animated.parallel([
          Animated.timing(opacity, { toValue: 1, duration: 140, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          Animated.timing(translateY, { toValue: -10, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]),
        Animated.delay(1600),
        Animated.parallel([
          Animated.timing(opacity, { toValue: 0, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
          Animated.timing(translateY, { toValue: -18, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
        ]),
      ]).start(() => {
        setBonuses((p) => p.filter((x) => x.id !== bId));
      });

      return bId;
    },
    []
  );

  const onCatchFish = useCallback(
    (fishId: string) => {
      if (mode !== 'play') return;

      const now = Date.now();
      if (now - lastTapTsRef.current < TAP_COOLDOWN_MS) return;
      lastTapTsRef.current = now;

      const fish = swimmersRef.current.find((f) => f.id === fishId);
      if (!fish) return;

      const earned = fish.kind === dailyFishRef.current ? 2 : 1;

      const a = animRef.current.get(fish.id);
      if (a) a.stop();
      animRef.current.delete(fish.id);

      showBonus(fish, earned);

      setSwimmers((prev) => {
        const target = dailyFishRef.current;
        const kind: FishKind = Math.random() < 0.28 ? target : pickOtherKind(target);
        const dir = dirForKind(kind);

        const nf: SwimFish = {
          id: uid(),
          kind,
          dir,
          y: randomY(),
          size: randomSize(),
          animX: new Animated.Value(startXForDir(dir)),
          durationMs: pickDuration(),
        };

        const replaced = prev.map((x) => (x.id === fish.id ? nf : x));
        const next = ensureAtLeastOneTargetSoft(replaced, target);

        swimmersRef.current = next;
        pendingStartRef.current.push(nf.id);

        return next;
      });

      requestAnimationFrame(() => {
        const ids = pendingStartRef.current.splice(0, pendingStartRef.current.length);
        ids.forEach((id) => {
          if (!animRef.current.has(id)) animateFishById(id);
        });
        swimmersRef.current.forEach((f) => {
          if (!animRef.current.has(f.id)) animateFishById(f.id);
        });
      });

      addFishToWallet(fish.kind, 1).then(async () => {
        const w = await getWallet();
        setWalletState(w);
      });

      setTotalPoints((p) => {
        const nextTotal = p + earned;
        const prevBucket = Math.floor(p / MAX_POINTS);
        const nextBucket = Math.floor(nextTotal / MAX_POINTS);

        addToTotal(earned);

        if (nextBucket !== prevBucket) {
          requestAnimationFrame(() => rotatePriorityFishSoft());
        }

        return nextTotal;
      });
    },
    [
      addToTotal,
      animateFishById,
      ensureAtLeastOneTargetSoft,
      mode,
      pickDuration,
      randomSize,
      randomY,
      rotatePriorityFishSoft,
      showBonus,
      startXForDir,
    ]
  );

  const onShare = useCallback(async () => {
    try {
      await Share.share({ message: `Daily Arcade • Score ${totalPointsRef.current}` });
    } catch {}
  }, []);

  const closeOnlyByX = useCallback(() => {
    stopAll();
    navigation.goBack();
  }, [navigation, stopAll]);

  const Header = ({ title }: { title: string }) => (
    <Animated.View
      style={[
        styles.header,
        {
          paddingTop: sizes.headerTop,
          opacity: mode === 'intro' ? appearIntro : appearPlayTop,
          transform: [
            {
              translateY:
                (mode === 'intro' ? appearIntro : appearPlayTop).interpolate({
                  inputRange: [0, 1],
                  outputRange: [-8, 0],
                }),
            },
          ],
        },
      ]}
    >
      <View style={styles.headerSide}>
        <Pressable hitSlop={12} onPress={closeOnlyByX}>
          <Text style={styles.close}>×</Text>
        </Pressable>
      </View>

      <Text style={[styles.headerTitle, { fontSize: sizes.titleFont }]}>{title}</Text>

      <View style={styles.headerSide} />
    </Animated.View>
  );

  const WalletRow = () => {
    const fishSizeW = isTiny ? 20 : 22;
    const fishSizeH = isTiny ? 15 : 16;

    return (
      <View style={[styles.walletRow, { gap: sizes.walletGap }]}>
        <View style={[styles.walletItem, { paddingHorizontal: sizes.walletChipPadH, paddingVertical: sizes.walletChipPadV }]}>
          <Image source={FISH[0]} resizeMode="contain" style={{ width: fishSizeW, height: fishSizeH }} />
          <Text style={[styles.walletText, { fontSize: sizes.walletFont }]}>{wallet.f0}</Text>
        </View>

        <View style={[styles.walletItem, { paddingHorizontal: sizes.walletChipPadH, paddingVertical: sizes.walletChipPadV }]}>
          <Image source={FISH[1]} resizeMode="contain" style={{ width: fishSizeW, height: fishSizeH }} />
          <Text style={[styles.walletText, { fontSize: sizes.walletFont }]}>{wallet.f1}</Text>
        </View>

        <View style={[styles.walletItem, { paddingHorizontal: sizes.walletChipPadH, paddingVertical: sizes.walletChipPadV }]}>
          <Image source={FISH[2]} resizeMode="contain" style={{ width: fishSizeW, height: fishSizeH }} />
          <Text style={[styles.walletText, { fontSize: sizes.walletFont }]}>{wallet.f2}</Text>
        </View>
      </View>
    );
  };

  if (mode === 'intro') {
    const dir = dirForKind(dailyFish);
    const flipX = flipForMovement(dailyFish, dir);

    return (
      <ImageBackground source={bgIntro} style={styles.bg} resizeMode="cover">
        <Header title="DAILY ARCADE" />

        <View style={styles.centerWrap}>
          <Animated.View
            style={{
              opacity: appearIntro,
              transform: [
                {
                  translateY: appearIntro.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
                {
                  scale: appearIntro.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.985, 1],
                  }),
                },
              ],
            }}
          >
            <ImageBackground
              source={panel}
              resizeMode="stretch"
              style={[styles.introPanel, { width: sizes.panelW, height: sizes.panelHIntro }]}
            >
              <Text style={[styles.introText, { fontSize: sizes.introTextFont, lineHeight: sizes.introTextLine }]}>
                You can catch any fish.{'\n'}
                The fish shown gives 2 points.{'\n'}
                All other fish give 1 point.{'\n'}
                Every 15 points, the shown fish changes automatically.
              </Text>

              <Image
                source={FISH[dailyFish]}
                resizeMode="contain"
                style={{
                  width: sizes.fishBig,
                  height: sizes.fishBig,
                  marginTop: isTiny ? 10 : 12,
                  transform: [{ scaleX: flipX }],
                }}
              />

              <Text style={[styles.introProgress, { marginTop: isTiny ? 8 : 10 }]}>
                {progress}/{MAX_POINTS}
              </Text>

              <View style={{ marginTop: isTiny ? 10 : 12 }}>
                <Text style={[styles.walletLabel, { fontSize: isTiny ? 11 : 12 }]}>Wallet</Text>
                <WalletRow />
              </View>
            </ImageBackground>
          </Animated.View>

          <Animated.View
            style={{
              marginTop: isTiny ? 16 : 22,
              opacity: appearIntro,
              transform: [
                {
                  translateY: appearIntro.interpolate({
                    inputRange: [0, 1],
                    outputRange: [16, 0],
                  }),
                },
              ],
            }}
          >
            <Btn title="START" width={sizes.startW} height={sizes.startH} onPress={startGame} />
          </Animated.View>

          <Animated.View
            style={{
              marginTop: isTiny ? 10 : 12,
              opacity: appearIntro,
              transform: [
                {
                  translateY: appearIntro.interpolate({
                    inputRange: [0, 1],
                    outputRange: [10, 0],
                  }),
                },
              ],
            }}
          >
            <Pressable onPress={onShare}>
              <Text style={[styles.shareMini, { fontSize: isTiny ? 12 : 13 }]}>Share</Text>
            </Pressable>
          </Animated.View>
        </View>
      </ImageBackground>
    );
  }

  return (
    <ImageBackground source={bgGame} style={styles.bg} resizeMode="cover">
      <Header title="DAILY ARCADE" />

      <Animated.View
        style={{
          marginTop: isTiny ? 8 : 10,
          alignItems: 'center',
          opacity: appearPlayTop,
          transform: [
            {
              translateY: appearPlayTop.interpolate({
                inputRange: [0, 1],
                outputRange: [10, 0],
              }),
            },
          ],
        }}
      >
        <ImageBackground
          source={btnBg}
          resizeMode="stretch"
          style={[styles.topBadge, { width: sizes.topBadgeW, height: sizes.topBadgeH }]}
        >
          <Image
            source={FISH[dailyFish]}
            resizeMode="contain"
            style={{
              width: isTiny ? 38 : 42,
              height: isTiny ? 28 : 30,
              transform: [{ scaleX: flipForMovement(dailyFish, dirForKind(dailyFish)) }],
            }}
          />
          <Text style={[styles.badgeText, { fontSize: sizes.hudFont }]}>{progress}/{MAX_POINTS}</Text>
        </ImageBackground>

        <Text style={[styles.levelText, { fontSize: isTiny ? 12 : 14, marginTop: sizes.topClusterGap }]}>
          Speed x{speedMul.toFixed(1)}
        </Text>

        <View style={{ marginTop: sizes.topClusterGap }}>
          <WalletRow />
        </View>
      </Animated.View>

      <Animated.View
        style={[
          styles.field,
          {
            opacity: appearFish,
            transform: [
              {
                translateY: appearFish.interpolate({
                  inputRange: [0, 1],
                  outputRange: [6, 0],
                }),
              },
            ],
          },
        ]}
        pointerEvents="box-none"
      >
        {swimmers.map((f) => {
          const flipX = flipForMovement(f.kind, f.dir);

          return (
            <Animated.View
              key={f.id}
              style={[
                styles.fishWrap,
                {
                  top: f.y,
                  width: f.size,
                  height: f.size * 0.7,
                  transform: [{ translateX: f.animX }],
                },
              ]}
            >
              <Pressable onPress={() => onCatchFish(f.id)} hitSlop={HIT_SLOP} style={styles.fishPress}>
                <Image
                  source={FISH[f.kind]}
                  resizeMode="contain"
                  style={{ width: '100%', height: '100%', transform: [{ scaleX: flipX }] }}
                />
              </Pressable>
            </Animated.View>
          );
        })}

        {bonuses.map((b) => (
          <Animated.View
            key={b.id}
            style={[
              styles.bonusWrap,
              {
                top: b.top,
                left: b.left,
                opacity: b.opacity,
                transform: [{ translateY: b.translateY }],
              },
            ]}
            pointerEvents="none"
          >
            <Text style={styles.bonusText}>{b.text}</Text>
          </Animated.View>
        ))}
      </Animated.View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  header: {
    width: '100%',
    paddingHorizontal: 18,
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
    fontSize: 28,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#fff',
    fontWeight: '900',
    letterSpacing: 0.6,
    textAlign: 'center',
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  introPanel: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  introText: {
    color: '#1B1B1B',
    fontWeight: '700',
    textAlign: 'center',
  },
  introProgress: {
    color: '#1B1B1B',
    fontWeight: '900',
    fontSize: 16,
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
  topBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
  },
  badgeText: {
    color: '#1B1B1B',
    fontWeight: '900',
  },
  levelText: {
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '700',
  },
  field: {
    flex: 1,
    marginTop: 10,
  },
  fishWrap: {
    position: 'absolute',
    left: 0,
  },
  fishPress: {
    width: '100%',
    height: '100%',
  },
  walletLabel: {
    color: 'rgba(27,27,27,0.85)',
    fontWeight: '900',
    textAlign: 'center',
  },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  walletText: {
    color: '#1B1B1B',
    fontWeight: '900',
  },
  shareMini: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  bonusWrap: {
    position: 'absolute',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bonusText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 26,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
});
