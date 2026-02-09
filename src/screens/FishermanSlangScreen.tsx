import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Image,
  Pressable,
  useWindowDimensions,
  Platform,
  BackHandler,
  Share,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'FishermanSlang'>;

const bg = require('../assets/bg_loader.png');
const man = require('../assets/onb_top_1.png');
const panel = require('../assets/onb_panel.png');
const btnBg = require('../assets/onb_button_bg.png');

const WORDS = [
  'Bite',
  'Hit',
  'Strike',
  'Nibble',
  'No bite',
  'Dead water',
  'On the bite',
  'Fish on',
  'Hooked',
  'Missed',
  'Set the hook',
  'Playing the fish',
  'Landed',
  'Lost it',
  'Break-off',
  'Snag',
  'Tangle',
  'Rig',
  'Setup',
  'Bait',
  'Groundbait',
  'Chum',
  'Spot',
  'Hole',
  'Drop-off',
  'Edge',
  'School',
  'Feeding frenzy',
  'Keeper',
  'Undersized',
  'Trophy',
  'Junk fish',
  'Take',
  'Run',
  'Holding',
  'Moving',
  'Shallow',
  'Deep',
  'Near shore',
  'Offshore',
  'Topwater',
  'Bottom',
  'Float fishing',
  'Bottom fishing',
  'Spinning',
  'Live bait',
  'Recast',
  'Retie',
  'Dialed in',
  'Tough day',
] as const;

type Mode = 'intro' | 'input' | 'loader' | 'result';

function norm(s: string) {
  return s.trim();
}

function pickRandomDifferent(list: readonly string[], exclude?: string) {
  if (list.length === 0) return '';
  if (!exclude) return list[Math.floor(Math.random() * list.length)];
  if (list.length === 1) return list[0];

  let next = exclude;
  let guard = 0;
  while (next === exclude && guard < 25) {
    next = list[Math.floor(Math.random() * list.length)];
    guard++;
  }
  return next;
}

function FancyBtn({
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
    <Pressable onPress={onPress} disabled={!!disabled} style={{ alignSelf: 'center' }}>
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

type KeySpec =
  | { t: string; kind?: 'char' }
  | { t: 'SPACE'; kind: 'space' }
  | { t: '⌫'; kind: 'back' }
  | { t: 'CLEAR'; kind: 'clear' }
  | { t: 'OK'; kind: 'ok' };

const ROWS: KeySpec[][] = [
  'QWERTYUIOP'.split('').map((t) => ({ t })),
  'ASDFGHJKL'.split('').map((t) => ({ t })),
  [{ t: '⌫', kind: 'back' }, ...'ZXCVBNM'.split('').map((t) => ({ t })), { t: 'OK', kind: 'ok' }],
  [{ t: 'SPACE', kind: 'space' }, { t: 'CLEAR', kind: 'clear' }],
];

export default function FishermanSlangScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;

  const sizes = useMemo(() => {
    const headerTop = insets.top + (isTiny ? 10 : 14);

    const manW = Math.min(360, width - 50);
    const manH = Math.round(manW * 0.82);

    const panelW = Math.min(420, width - 44);

    const introPanelH = isTiny ? 126 : 138;
    const inputPanelH = isTiny ? 168 : 180;
    const resultPanelH = isTiny ? 118 : 130;

    const btnW = Math.min(240, Math.round(width * 0.62));
    const btnH = isTiny ? 54 : 58;

    const kbW = panelW;
    const kbPad = isTiny ? 10 : 12;

    const cols = 10;
    const gap = isTiny ? 5 : 6;

    const innerW = kbW - kbPad * 2;
    const keyW = Math.floor((innerW - gap * (cols - 1)) / cols);
    const keyH = isTiny ? 34 : 38;

    return {
      headerTop,
      manW,
      manH,
      panelW,
      introPanelH,
      inputPanelH,
      resultPanelH,
      btnW,
      btnH,
      kbW,
      kbPad,
      keyW,
      keyH,
      gap,
    };
  }, [insets.top, width, isTiny]);

  const [mode, setMode] = useState<Mode>('intro');
  const [typed, setTyped] = useState<string>('');
  const [resultWord, setResultWord] = useState<string>('');

  const typedRef = useRef('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    typedRef.current = typed;
  }, [typed]);

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(10)).current;
  const spin = useRef(new Animated.Value(0)).current;

  const runIn = useCallback(() => {
    fade.setValue(0);
    slide.setValue(10);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [fade, slide]);

  const startSpinner = useCallback(() => {
    spin.setValue(0);
    Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 700,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [spin]);

  const stopSpinner = useCallback(() => {
    spin.stopAnimation();
  }, [spin]);

  useEffect(() => {
    runIn();
    if (mode === 'loader') startSpinner();
    else stopSpinner();
  }, [mode, runIn, startSpinner, stopSpinner]);

  const closeOnly = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    navigation.goBack();
  }, [navigation]);

  useFocusEffect(
    useCallback(() => {
      navigation.setOptions({
        headerShown: false,
        gestureEnabled: false,
      });

      if (Platform.OS !== 'android') return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => sub.remove();
    }, [navigation])
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const goInput = useCallback(() => {
    setTyped('');
    setResultWord('');
    setMode('input');
  }, []);

  const runSearch = useCallback(() => {
    const w = norm(typedRef.current);
    if (!w) return;

    setMode('loader');

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const picked = pickRandomDifferent(WORDS, resultWord);
      setResultWord(picked);
      setMode('result');
    }, 2000);
  }, [resultWord]);

  const tryAgain = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTyped('');
    setResultWord('');
    setMode('input');
  }, []);

  const doShare = useCallback(async () => {
    try {
      await Share.share({
        message: `WORD: ${typedRef.current.trim() || '-'}\n\n${resultWord || '-'}`,
      });
    } catch {}
  }, [resultWord]);

  const addChar = useCallback((c: string) => {
    setTyped((p) => (p + c).slice(0, 28));
  }, []);

  const backspace = useCallback(() => {
    setTyped((p) => (p.length ? p.slice(0, -1) : p));
  }, []);

  const clear = useCallback(() => {
    setTyped('');
  }, []);

  const addSpace = useCallback(() => {
    setTyped((p) => {
      if (!p.length) return p;
      if (p.endsWith(' ')) return p;
      return (p + ' ').slice(0, 28);
    });
  }, []);

  const onKey = useCallback(
    (k: KeySpec) => {
      if (mode !== 'input') return;

      if (k.kind === 'back') return backspace();
      if (k.kind === 'clear') return clear();
      if (k.kind === 'space') return addSpace();
      if (k.kind === 'ok') return runSearch();

      addChar(k.t);
    },
    [addChar, addSpace, backspace, clear, mode, runSearch]
  );

  const spinDeg = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const Header = ({ title }: { title: string }) => (
    <View style={[styles.header, { paddingTop: sizes.headerTop }]}>
      <Pressable hitSlop={12} onPress={closeOnly} style={styles.headerSide}>
        <Text style={styles.close}>×</Text>
      </Pressable>

      <Text style={[styles.headerTitle, { fontSize: isTiny ? 13 : 14 }]}>{title}</Text>

      <View style={styles.headerSide} />
    </View>
  );

  const AnimatedWrap = ({ children }: { children: React.ReactNode }) => (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>{children}</Animated.View>
  );

  const getKeyWidth = useCallback(
    (k: KeySpec) => {
      const kind = k.kind || 'char';
      if (kind === 'back' || kind === 'ok') return Math.floor(sizes.keyW * 1.35);
      return sizes.keyW;
    },
    [sizes.keyW]
  );

  return (
    <ImageBackground source={bg} style={styles.bg} resizeMode="cover">
      <Header title="FISHERMAN'S SLANG" />

      {mode === 'intro' && (
        <View style={styles.center}>
          <AnimatedWrap>
            <Image source={man} resizeMode="contain" style={{ width: sizes.manW, height: sizes.manH }} />

            <ImageBackground
              source={panel}
              resizeMode="stretch"
              style={[styles.panel, { width: sizes.panelW, height: sizes.introPanelH, marginTop: 10 }]}
            >
              <Text style={[styles.panelText, { fontSize: isTiny ? 11.8 : 12.6, lineHeight: isTiny ? 16 : 18 }]}>
                Fishermen have their own language. Write a word — I will twist it in our way and explain what it means
                near the water.
              </Text>
            </ImageBackground>

            <View style={{ marginTop: 14 }}>
              <FancyBtn title="Write word" width={sizes.btnW} height={sizes.btnH} onPress={goInput} />
            </View>
          </AnimatedWrap>
        </View>
      )}

      {mode === 'input' && (
        <View style={[styles.center, { justifyContent: 'center' }]}>
          <AnimatedWrap>
            <ImageBackground
              source={panel}
              resizeMode="stretch"
              style={[styles.panel, { width: sizes.panelW, height: sizes.inputPanelH }]}
            >
              <Text style={[styles.inputTitle, { fontSize: isTiny ? 13 : 14 }]}>Enter your word:</Text>

              <View style={[styles.inputBox, { height: isTiny ? 40 : 44 }]}>
                <Text numberOfLines={1} style={[styles.inputText, { fontSize: isTiny ? 13 : 14 }]}>
                  {typed.length ? typed : 'Example'}
                </Text>
              </View>
            </ImageBackground>

            <ImageBackground
              source={panel}
              resizeMode="stretch"
              style={[
                styles.kbPanel,
                {
                  width: sizes.kbW,
                  marginTop: isTiny ? 10 : 12,
                  paddingHorizontal: sizes.kbPad,
                  paddingVertical: sizes.kbPad,
                },
              ]}
            >
              {ROWS.map((row, rIdx) => {
                const gap = sizes.gap;

                if (rIdx === 3) {
                  const spaceW = sizes.keyW * 7 + gap * 6;
                  const clearW = sizes.keyW * 3 + gap * 2;

                  return (
                    <View key={`row_${rIdx}`} style={[styles.kbRow, { marginTop: gap }]}>
                      <Pressable
                        onPress={() => onKey({ t: 'SPACE', kind: 'space' })}
                        style={[styles.key, { width: spaceW, height: sizes.keyH }]}
                      >
                        <Text style={styles.keyText}>SPACE</Text>
                      </Pressable>

                      <View style={{ width: gap }} />

                      <Pressable
                        onPress={() => onKey({ t: 'CLEAR', kind: 'clear' })}
                        style={[styles.key, { width: clearW, height: sizes.keyH }]}
                      >
                        <Text style={styles.keyText}>CLEAR</Text>
                      </Pressable>
                    </View>
                  );
                }

                const widths = row.map(getKeyWidth);
                const rowW = widths.reduce((s, w) => s + w, 0) + gap * (row.length - 1);
                const innerW = sizes.kbW - sizes.kbPad * 2;
                const leftPad = Math.max(0, (innerW - rowW) / 2);

                return (
                  <View
                    key={`row_${rIdx}`}
                    style={[
                      styles.kbRow,
                      { marginTop: rIdx === 0 ? 0 : gap, paddingLeft: leftPad },
                    ]}
                  >
                    {row.map((k, i) => {
                      const w = widths[i];
                      return (
                        <React.Fragment key={`${rIdx}_${i}_${k.t}`}>
                          <Pressable onPress={() => onKey(k)} style={[styles.key, { width: w, height: sizes.keyH }]}>
                            <Text style={styles.keyText}>{k.t}</Text>
                          </Pressable>
                          {i !== row.length - 1 && <View style={{ width: gap }} />}
                        </React.Fragment>
                      );
                    })}
                  </View>
                );
              })}
            </ImageBackground>

            <View style={{ marginTop: isTiny ? 12 : 14 }}>
              <FancyBtn title="NEXT" width={sizes.btnW} height={sizes.btnH} onPress={runSearch} disabled={!typed.trim()} />
            </View>
          </AnimatedWrap>
        </View>
      )}

      {mode === 'loader' && (
        <View style={styles.center}>
          <AnimatedWrap>
            <View style={styles.loaderBox}>
              <Animated.View style={{ transform: [{ rotate: spinDeg }] }}>
                <View style={styles.loaderRing} />
              </Animated.View>
            </View>
          </AnimatedWrap>
        </View>
      )}

      {mode === 'result' && (
        <View style={styles.center}>
          <AnimatedWrap>
            <View style={{ alignItems: 'center' }}>
              <View style={{ alignItems: 'center', marginBottom: isTiny ? 10 : 14 }}>
                <Text style={[styles.wordLabel, { fontSize: isTiny ? 11 : 12 }]}>WORD:</Text>
                <Text style={[styles.wordBig, { fontSize: isTiny ? 26 : 28 }]}>{typed.trim() || '-'}</Text>
              </View>

              <ImageBackground
                source={panel}
                resizeMode="stretch"
                style={[styles.panel, { width: sizes.panelW, height: sizes.resultPanelH }]}
              >
                <Text style={[styles.meaning, { fontSize: isTiny ? 14 : 15 }]}>{resultWord}</Text>
              </ImageBackground>

              <View style={{ marginTop: isTiny ? 12 : 14, gap: isTiny ? 10 : 12 }}>
                <FancyBtn title="TRY AGAIN" width={sizes.btnW} height={sizes.btnH} onPress={tryAgain} />
                <FancyBtn title="SHARE" width={sizes.btnW} height={sizes.btnH} onPress={doShare} />
                <FancyBtn title="EXIT" width={sizes.btnW} height={sizes.btnH} onPress={closeOnly} />
              </View>
            </View>
          </AnimatedWrap>
        </View>
      )}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },

  header: {
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSide: { width: 44, alignItems: 'flex-start' },
  close: { color: '#fff', fontSize: 26, fontWeight: '700' },
  headerTitle: { color: '#fff', fontWeight: '900', letterSpacing: 0.6 },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },

  panel: {
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  panelText: {
    color: '#1B1B1B',
    fontWeight: '800',
    textAlign: 'center',
  },

  btn: { alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#1B1B1B', fontSize: 15, fontWeight: '900', letterSpacing: 0.4 },

  inputTitle: { color: '#1B1B1B', fontWeight: '900', marginBottom: 10 },
  inputBox: {
    width: '100%',
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  inputText: { color: '#fff', fontWeight: '900' },

  kbPanel: {
    justifyContent: 'center',
    borderRadius: 16,
    overflow: 'hidden',
  },
  kbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  key: {
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    color: '#fff',
    fontWeight: '900',
    letterSpacing: 0.4,
    fontSize: 12,
  },

  loaderBox: {
    width: 92,
    height: 92,
    borderRadius: 16,
    backgroundColor: '#E24A3B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.35)',
    borderTopColor: '#fff',
  },

  wordLabel: { color: 'rgba(255,255,255,0.7)', fontWeight: '900', letterSpacing: 0.5 },
  wordBig: { color: '#fff', fontWeight: '900', letterSpacing: 0.8, marginTop: 2 },

  meaning: { color: '#1B1B1B', fontWeight: '900', textAlign: 'center' },
});
