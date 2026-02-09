import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Pressable,
  ScrollView,
  TextInput,
  Modal,
  Share,
  BackHandler,
  Platform,
  useWindowDimensions,
  Image,
  Animated,
  Easing,
  Keyboard,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';

const BG = require('../assets/bg_daily_intro.png');
const PANEL = require('../assets/onb_panel.png');
const BTN_BG = require('../assets/onb_button_bg.png');
const NEW_BADGE = require('../assets/onb_top_3.png');
const DECOR_EMPTY = require('../assets/onb_top_4.png');

type Props = NativeStackScreenProps<RootStackParamList, 'Thoughts'>;

type TabKey = 'thoughts' | 'place';
type ActiveField = 'tText' | 'pName' | 'pDesc' | null;

type ThoughtEntry = {
  id: string;
  kind: TabKey;
  createdAt: number;
  date: string;
  time: string;

  text?: string;
  placeName?: string;
  placeDesc?: string;

  isNew?: boolean;
};

const KEY_THOUGHTS = 'thoughts_entries_v10';

function pad2(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}
function formatDate(d: Date) {
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`;
}
function formatTime(d: Date) {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function nowDateTime() {
  const d = new Date();
  return { date: formatDate(d), time: formatTime(d) };
}

function buildDateOptionsToEnd2026(daysBack: number) {
  const out: { label: string; value: string }[] = [];
  const today = new Date();

  const end = new Date(2026, 11, 31);
  end.setHours(12, 0, 0, 0);

  if (today.getTime() > end.getTime()) {
    for (let i = 0; i <= daysBack; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const v = formatDate(d);
      out.push({ label: v, value: v });
    }
    return out;
  }

  const start = new Date(today);
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - daysBack);

  const cur = new Date(start);
  while (cur.getTime() <= end.getTime()) {
    const v = formatDate(cur);
    out.push({ label: v, value: v });
    cur.setDate(cur.getDate() + 1);
  }

  out.reverse();
  return out;
}

function buildTimeOptions(stepMinutes: number) {
  const out: { label: string; value: string }[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += stepMinutes) {
      const v = `${pad2(h)}:${pad2(m)}`;
      out.push({ label: v, value: v });
      if (stepMinutes <= 0) break;
    }
  }
  return out;
}

function safeParseArray<T>(s: string | null): T[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

function clip(s: string, max: number) {
  const t = (s || '').trim();
  if (t.length <= max) return t;
  return t.slice(0, max).trimEnd() + '…';
}

function entryTitle(e: ThoughtEntry) {
  if (e.kind === 'thoughts') return 'Thought';
  return e.placeName?.trim() || 'Place visited';
}

function entryBody(e: ThoughtEntry) {
  if (e.kind === 'thoughts') return e.text?.trim() || '';
  return (e.placeDesc?.trim() || '').trim();
}

async function readEntries(): Promise<ThoughtEntry[]> {
  const s = await AsyncStorage.getItem(KEY_THOUGHTS);
  return safeParseArray<ThoughtEntry>(s);
}
async function writeEntries(v: ThoughtEntry[]) {
  try {
    await AsyncStorage.setItem(KEY_THOUGHTS, JSON.stringify(v));
  } catch {}
}

function Btn({
  title,
  onPress,
  w,
  disabled,
}: {
  title: string;
  onPress: () => void;
  w?: number;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!!disabled} style={{ alignSelf: 'center' }}>
      <ImageBackground
        source={BTN_BG}
        resizeMode="stretch"
        style={[styles.btn, { width: w ?? 190, opacity: disabled ? 0.55 : 1 }]}
      >
        <Text style={styles.btnText}>{title}</Text>
      </ImageBackground>
    </Pressable>
  );
}

function SegBtn({
  title,
  active,
  onPress,
}: {
  title: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={10}>
      <View style={[styles.segBtn, active && styles.segBtnActive]}>
        <Text style={[styles.segText, active && styles.segTextActive]}>{title}</Text>
      </View>
    </Pressable>
  );
}

function PickerRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.pickerRow} hitSlop={8}>
      <Text style={styles.pickerLabel}>{label}</Text>
      <Text style={styles.pickerValue}>{value}</Text>
    </Pressable>
  );
}

function PickerSheet({
  title,
  items,
  onPick,
  onClose,
}: {
  title: string;
  items: { label: string; value: string }[];
  onPick: (v: string) => void;
  onClose: () => void;
}) {
  return (
    <View style={styles.sheetWrap}>
      <ImageBackground source={PANEL} resizeMode="stretch" style={styles.sheetCard}>
        <View style={styles.sheetHeader}>
          <Pressable hitSlop={12} onPress={onClose}>
            <Text style={styles.sheetClose}>×</Text>
          </Pressable>
          <Text style={styles.sheetTitle}>{title}</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
          {items.map((it) => (
            <Pressable
              key={it.value}
              onPress={() => {
                onPick(it.value);
                onClose();
              }}
              style={styles.sheetItem}
            >
              <Text style={styles.sheetItemText}>{it.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </ImageBackground>
    </View>
  );
}

function TinyKeyboard({
  onKey,
  onBackspace,
  onSpace,
  onEnter,
  onClose,
  containerWidth,
  isTiny,
}: {
  onKey: (ch: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  onEnter: () => void;
  onClose: () => void;
  containerWidth: number;
  isTiny: boolean;
}) {
  const row1 = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
  const row2 = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
  const row3 = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];

  const outerPad = isTiny ? 8 : 10;
  const gap = isTiny ? 4 : 6;
  const keyHPad = isTiny ? 6 : 8;
  const keyVPad = isTiny ? 9 : 10;
  const minKeyW = isTiny ? 22 : 26;

  const usableW = Math.max(0, containerWidth - outerPad * 2);

  const computeKeyW = (count: number) => {
    const totalGaps = gap * (count - 1);
    const w = (usableW - totalGaps) / count;
    return Math.max(minKeyW, Math.floor(w));
  };

  const w10 = computeKeyW(10);
  const w9 = computeKeyW(9);

  const Key = ({
    label,
    w,
    flex,
    onPress,
  }: {
    label: string;
    w?: number;
    flex?: number;
    onPress: () => void;
  }) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.kKey,
        { paddingHorizontal: keyHPad, paddingVertical: keyVPad },
        w ? { width: w } : null,
        flex ? { flex } : null,
      ]}
    >
      <Text style={[styles.kKeyText, isTiny ? { fontSize: 11 } : null]}>{label}</Text>
    </Pressable>
  );

  const Row = ({ children }: { children: React.ReactNode }) => (
    <View style={[styles.kRow, { columnGap: gap }]}>{children}</View>
  );

  const w3 = computeKeyW(9);
  const wBack = Math.max(minKeyW + (isTiny ? 8 : 10), Math.floor(w3 * 1.15));
  const wEnter = wBack;

  const lettersCount = 7;
  const gaps3 = gap * (9 - 1);
  const remainW = usableW - gaps3 - wBack - wEnter;
  const wLetter3 = Math.max(minKeyW, Math.floor(remainW / lettersCount));

  return (
    <View style={[styles.kWrap, { padding: outerPad }]}>
      <View style={styles.kTopRow}>
        <Text style={styles.kTitle}>Keyboard</Text>
        <Pressable hitSlop={10} onPress={onClose}>
          <Text style={styles.kClose}>×</Text>
        </Pressable>
      </View>

      <Row>
        {row1.map((k) => (
          <Key key={k} label={k} w={w10} onPress={() => onKey(k)} />
        ))}
      </Row>

      <Row>
        {row2.map((k) => (
          <Key key={k} label={k} w={w9} onPress={() => onKey(k)} />
        ))}
      </Row>

      <Row>
        <Key label="⌫" w={wBack} onPress={onBackspace} />
        {row3.map((k) => (
          <Key key={k} label={k} w={wLetter3} onPress={() => onKey(k)} />
        ))}
        <Key label="↵" w={wEnter} onPress={onEnter} />
      </Row>

      <View style={{ height: gap }} />

      <View style={[styles.kRow, { columnGap: gap }]}>
        <Key label="SPACE" flex={1} onPress={onSpace} />
      </View>
    </View>
  );
}

export default function ThoughtsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isTiny = height < 700;
  const isSmall = height < 780;

  const cardW = Math.min(360, width - 36);
  const topPad = insets.top + (isTiny ? 8 : 16);
  const bottomPad = insets.bottom + (isTiny ? 10 : 16);

  const quoteFont = isTiny ? 15 : 17;
  const quoteLine = isTiny ? 20 : 22;
  const decorW = isTiny ? 124 : 140;
  const decorH = isTiny ? 52 : 60;

  const modalMaxH = isTiny ? 600 : 720;
  const inputBigH = isTiny ? 70 : 110; 
  const inputBigHWhenKb = isTiny ? 60 : 96; 

  const keyboardScale = isTiny ? 0.92 : 1;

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

  const [entries, setEntries] = useState<ThoughtEntry[]>([]);
  const sortedEntries = useMemo(() => [...entries].sort((a, b) => b.createdAt - a.createdAt), [entries]);
  const latest = useMemo(() => (sortedEntries.length ? sortedEntries[0] : null), [sortedEntries]);

  const [openAdd, setOpenAdd] = useState(false);
  const [tab, setTab] = useState<TabKey>('thoughts');

  const [tText, setTText] = useState('');
  const [tDate, setTDate] = useState('');
  const [tTime, setTTime] = useState('');

  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pDate, setPDate] = useState('');
  const [pTime, setPTime] = useState('');

  const [activeField, setActiveField] = useState<ActiveField>(null);
  const dateOptions = useMemo(() => buildDateOptionsToEnd2026(60), []);
  const timeOptions = useMemo(() => buildTimeOptions(5), []);
  const [datePickerOpen, setDatePickerOpen] = useState<null | 't' | 'p'>(null);
  const [timePickerOpen, setTimePickerOpen] = useState<null | 't' | 'p'>(null);

  const [openedId, setOpenedId] = useState<string | null>(null);
  const openedEntry = useMemo(
    () => (openedId ? sortedEntries.find((e) => e.id === openedId) ?? null : null),
    [openedId, sortedEntries]
  );

  const appear = useRef(new Animated.Value(0)).current;
  const cardSwap = useRef(new Animated.Value(0)).current;
  const modalIn = useRef(new Animated.Value(0)).current;
  const detailIn = useRef(new Animated.Value(0)).current;

  const runAppear = useCallback(() => {
    appear.setValue(0);
    Animated.timing(appear, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [appear]);

  const runCardSwap = useCallback(() => {
    cardSwap.setValue(0);
    Animated.timing(cardSwap, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [cardSwap]);

  const runModalEnter = useCallback(() => {
    modalIn.setValue(0);
    Animated.timing(modalIn, {
      toValue: 1,
      duration: 230,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [modalIn]);

  const runDetailEnter = useCallback(() => {
    detailIn.setValue(0);
    Animated.timing(detailIn, {
      toValue: 1,
      duration: 230,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [detailIn]);

  const load = useCallback(async () => {
    const arr = await readEntries();
    const clean = arr
      .filter((x: any) => x && typeof x === 'object' && typeof x.id === 'string' && typeof x.createdAt === 'number')
      .slice(0, 200);
    setEntries(clean);
  }, []);

  useEffect(() => {
    load();
    runAppear();
  }, [load, runAppear]);

  useFocusEffect(
    useCallback(() => {
      load();
      return;
    }, [load])
  );

  useEffect(() => {
    runCardSwap();
  }, [latest, runCardSwap]);

  const resetAddState = useCallback(() => {
    const { date, time } = nowDateTime();
    setTab('thoughts');

    setTText('');
    setTDate(date);
    setTTime(time);

    setPName('');
    setPDesc('');
    setPDate(date);
    setPTime(time);

    setActiveField(null);
    setDatePickerOpen(null);
    setTimePickerOpen(null);
  }, []);

  const onOpenAdd = useCallback(() => {
    resetAddState();
    setOpenAdd(true);
    runModalEnter();
  }, [resetAddState, runModalEnter]);

  const onCloseAdd = useCallback(() => setOpenAdd(false), []);

  const canSaveThought = tText.trim().length >= 3;
  const canSavePlace = pName.trim().length >= 2 && pDesc.trim().length >= 3;

  const persistAndSet = useCallback(async (next: ThoughtEntry[]) => {
    setEntries(next);
    await writeEntries(next);
  }, []);

  const onSave = useCallback(async () => {
    const id = `${Date.now()}_${Math.random().toString(16).slice(2)}`;

    const entry: ThoughtEntry =
      tab === 'thoughts'
        ? {
            id,
            kind: 'thoughts',
            createdAt: Date.now(),
            date: tDate || nowDateTime().date,
            time: tTime || nowDateTime().time,
            text: tText.trim(),
            isNew: true,
          }
        : {
            id,
            kind: 'place',
            createdAt: Date.now(),
            date: pDate || nowDateTime().date,
            time: pTime || nowDateTime().time,
            placeName: pName.trim(),
            placeDesc: pDesc.trim(),
            isNew: true,
          };

    const next = [entry, ...entries].slice(0, 200);
    await persistAndSet(next);

    setOpenAdd(false);
    setActiveField(null);
  }, [tab, tDate, tTime, tText, pDate, pTime, pName, pDesc, entries, persistAndSet]);

  const markAsNotNew = useCallback(
    async (id: string) => {
      const next = entries.map((e) => (e.id === id ? { ...e, isNew: false } : e));
      await persistAndSet(next);
    },
    [entries, persistAndSet]
  );

  const shareEntry = useCallback(
    async (e: ThoughtEntry) => {
      const message =
        e.kind === 'thoughts'
          ? `${e.text ?? ''}\n\n${e.date} • ${e.time}`
          : `${e.placeName ?? ''}\n\n${e.placeDesc ?? ''}\n\n${e.date} • ${e.time}`;

      try {
        await Share.share({ message });
      } catch {}

      if (e.isNew) await markAsNotNew(e.id);
    },
    [markAsNotNew]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      Alert.alert('Delete', 'Delete this entry?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const next = entries.filter((e) => e.id !== id);
            await persistAndSet(next);
            setOpenedId((cur) => (cur === id ? null : cur));
          },
        },
      ]);
    },
    [entries, persistAndSet]
  );

  const closeCustomKeyboard = useCallback(() => setActiveField(null), []);

  const applyKey = useCallback(
    (ch: string) => {
      if (!activeField) return;
      if (activeField === 'tText') setTText((v) => v + ch);
      if (activeField === 'pName') setPName((v) => v + ch);
      if (activeField === 'pDesc') setPDesc((v) => v + ch);
    },
    [activeField]
  );

  const backspace = useCallback(() => {
    if (!activeField) return;
    const cut = (v: string) => (v.length ? v.slice(0, -1) : v);
    if (activeField === 'tText') setTText((v) => cut(v));
    if (activeField === 'pName') setPName((v) => cut(v));
    if (activeField === 'pDesc') setPDesc((v) => cut(v));
  }, [activeField]);

  const space = useCallback(() => {
    if (!activeField) return;
    if (activeField === 'tText') setTText((v) => v + ' ');
    if (activeField === 'pName') setPName((v) => v + ' ');
    if (activeField === 'pDesc') setPDesc((v) => v + ' ');
  }, [activeField]);

  const enter = useCallback(() => {
    if (!activeField) return;
    if (activeField === 'tText') setTText((v) => v + '\n');
    if (activeField === 'pDesc') setPDesc((v) => v + '\n');
  }, [activeField]);

  const openDetail = useCallback(
    async (e: ThoughtEntry) => {
      setOpenedId(e.id);
      runDetailEnter();
      if (e.isNew) await markAsNotNew(e.id);
    },
    [runDetailEnter, markAsNotNew]
  );

  const modalW = Math.min(420, width - 36);
  const footerPad = activeField ? 8 : 12;

  return (
    <ImageBackground source={BG} style={styles.bg} resizeMode="cover">
      <Animated.View
        style={[
          styles.header,
          {
            paddingTop: topPad,
            opacity: appear,
            transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }],
          },
        ]}
      >
        <Pressable hitSlop={12} onPress={() => navigation.goBack()} style={styles.headerSide}>
          <Text style={styles.close}>×</Text>
        </Pressable>
        <Text style={styles.headerTitle}>THOUGHTS</Text>
        <View style={styles.headerSide} />
      </Animated.View>

      <View style={{ flex: 1, alignItems: 'center', paddingBottom: bottomPad }}>
        <Animated.View
          style={{
            width: cardW,
            opacity: appear,
            transform: [
              { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
              { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) },
            ],
          }}
        >
          <ImageBackground source={PANEL} resizeMode="stretch" style={[styles.card, { minHeight: isTiny ? 360 : 390 }]}>
            <Animated.View
              style={{
                opacity: cardSwap,
                transform: [{ translateY: cardSwap.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
              }}
            >
              {!sortedEntries.length ? (
                <>
                  <View
                    style={[
                      styles.emptyQuoteBox,
                      { width: isTiny ? '90%' : '92%', paddingVertical: isTiny ? 10 : 12 },
                    ]}
                  >
                    <Text style={[styles.emptyQuoteText, { fontSize: quoteFont, lineHeight: quoteLine }]}>
                      Sometimes it’s not what you catch that matters, but what you think. Write it down — the water
                      remembers.
                    </Text>
                  </View>

                  <View style={{ height: isTiny ? 8 : 10 }} />
                  <Image
                    source={DECOR_EMPTY}
                    resizeMode="contain"
                    style={{ alignSelf: 'center', width: decorW, height: decorH }}
                  />

                  <View style={{ height: isTiny ? 12 : 14 }} />
                  <Btn title="Add thought" onPress={onOpenAdd} w={isTiny ? 180 : 190} />
                </>
              ) : (
                <>
                  {latest?.isNew ? (
                    <View style={styles.newBadgeWrap}>
                      <Image
                        source={NEW_BADGE}
                        style={{ width: isTiny ? 50 : 56, height: isTiny ? 32 : 36 }}
                        resizeMode="contain"
                      />
                    </View>
                  ) : null}

                  <Text style={styles.listTitle}>Your entries</Text>

                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    style={{ marginTop: 10, maxHeight: isTiny ? 235 : 255 }}
                    contentContainerStyle={{ paddingBottom: 8 }}
                  >
                    {sortedEntries.map((e, idx) => {
                      const title = entryTitle(e);
                      const body = entryBody(e);
                      const isNewest = idx === 0;

                      return (
                        <Pressable
                          key={e.id}
                          onPress={() => openDetail(e)}
                          style={[styles.listItem, isNewest && styles.listItemNewest]}
                        >
                          <View style={{ flex: 1 }}>
                            <View style={styles.itemTopRow}>
                              <Text style={styles.itemTitle} numberOfLines={1}>
                                {title}
                              </Text>
                              {e.isNew ? <Text style={styles.itemNew}>NEW</Text> : null}
                            </View>

                            <Text style={styles.itemMeta}>
                              {e.date} • {e.time}
                            </Text>

                            <Text style={styles.itemBody}>{clip(body, 90)}</Text>
                          </View>

                          <Text style={styles.itemArrow}>›</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <View style={{ height: 12 }} />
                  <Btn title="Add thought" onPress={onOpenAdd} w={isTiny ? 180 : 190} />
                </>
              )}
            </Animated.View>
          </ImageBackground>
        </Animated.View>
      </View>

      <Modal visible={!!openedEntry} transparent animationType="fade" onRequestClose={() => {}}>
        <View style={styles.modalBg}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpenedId(null)} />

          {openedEntry ? (
            <Animated.View
              style={{
                width: modalW,
                opacity: detailIn,
                transform: [{ translateY: detailIn.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
              }}
            >
              <ImageBackground source={PANEL} resizeMode="stretch" style={[styles.modalCard, { maxHeight: modalMaxH }]}>
                <View style={styles.modalHeader}>
                  <Pressable hitSlop={12} onPress={() => setOpenedId(null)} style={styles.modalSide}>
                    <Text style={styles.modalClose}>×</Text>
                  </Pressable>
                  <Text style={styles.modalTitle}>ENTRY</Text>
                  <View style={styles.modalSide} />
                </View>

                <Text style={styles.detailTitle}>{entryTitle(openedEntry)}</Text>
                <Text style={styles.detailMeta}>
                  {openedEntry.date} • {openedEntry.time}
                </Text>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={{ marginTop: 10, maxHeight: isTiny ? 220 : 260 }}
                  contentContainerStyle={{ paddingBottom: 6 }}
                >
                  {openedEntry.kind === 'thoughts' ? (
                    <Text style={styles.detailBody}>{openedEntry.text}</Text>
                  ) : (
                    <>
                      <Text style={styles.detailPlaceName}>{openedEntry.placeName}</Text>
                      <View style={{ height: 8 }} />
                      <Text style={styles.detailBody}>{openedEntry.placeDesc}</Text>
                    </>
                  )}
                </ScrollView>

                <View style={{ height: 12 }} />
                <Btn title="SHARE" onPress={() => shareEntry(openedEntry)} w={isTiny ? 200 : 210} />
                <View style={{ height: 10 }} />
                <Btn title="DELETE" onPress={() => deleteEntry(openedEntry.id)} w={isTiny ? 200 : 210} />
              </ImageBackground>
            </Animated.View>
          ) : null}
        </View>
      </Modal>

      <Modal visible={openAdd} transparent animationType="fade" onRequestClose={() => {}}>
        <View style={styles.modalBg}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => {}} />

          <Animated.View
            style={{
              width: modalW,
              opacity: modalIn,
              transform: [{ translateY: modalIn.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
            }}
          >
            <ImageBackground source={PANEL} resizeMode="stretch" style={[styles.modalCard, { maxHeight: modalMaxH }]}>
              <View style={styles.modalHeader}>
                <Pressable
                  hitSlop={12}
                  onPress={() => {
                    closeCustomKeyboard();
                    onCloseAdd();
                  }}
                  style={styles.modalSide}
                >
                  <Text style={styles.modalClose}>×</Text>
                </Pressable>

                <Text style={styles.modalTitle}>ADD THOUGHTS</Text>
                <View style={styles.modalSide} />
              </View>

              <Text style={styles.chooseLabel}>Choose:</Text>

              <View style={styles.segRow}>
                <SegBtn
                  title="Thoughts"
                  active={tab === 'thoughts'}
                  onPress={() => {
                    setTab('thoughts');
                    setActiveField(null);
                  }}
                />
                <SegBtn
                  title="Place visited"
                  active={tab === 'place'}
                  onPress={() => {
                    setTab('place');
                    setActiveField(null);
                  }}
                />
              </View>

              <View style={{ height: 12 }} />

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 10 }}
              >
                {tab === 'thoughts' ? (
                  <>
                    <TextInput
                      value={tText}
                      onChangeText={setTText}
                      placeholder="Thought text"
                      placeholderTextColor="rgba(27,27,27,0.45)"
                      multiline
                      style={[styles.input, { height: activeField ? inputBigHWhenKb : inputBigH }]}
                      textAlignVertical="top"
                      keyboardType="default"
                      showSoftInputOnFocus={false}
                      onFocus={() => {
                        Keyboard.dismiss();
                        setActiveField('tText');
                      }}
                    />

                    <View style={{ height: 10 }} />

                    <PickerRow
                      label="Date created"
                      value={tDate}
                      onPress={() => {
                        setActiveField(null);
                        setTimePickerOpen(null);
                        setDatePickerOpen('t');
                      }}
                    />
                    <View style={{ height: 10 }} />

                    <PickerRow
                      label="Time"
                      value={tTime}
                      onPress={() => {
                        setActiveField(null);
                        setDatePickerOpen(null);
                        setTimePickerOpen('t');
                      }}
                    />
                  </>
                ) : (
                  <>
                    <TextInput
                      value={pName}
                      onChangeText={setPName}
                      placeholder="Place name"
                      placeholderTextColor="rgba(27,27,27,0.45)"
                      style={styles.input}
                      keyboardType="default"
                      showSoftInputOnFocus={false}
                      onFocus={() => {
                        Keyboard.dismiss();
                        setActiveField('pName');
                      }}
                    />

                    <View style={{ height: 10 }} />

                    <TextInput
                      value={pDesc}
                      onChangeText={setPDesc}
                      placeholder="Description / note"
                      placeholderTextColor="rgba(27,27,27,0.45)"
                      multiline
                      style={[styles.input, { height: activeField ? inputBigHWhenKb : inputBigH }]}
                      textAlignVertical="top"
                      keyboardType="default"
                      showSoftInputOnFocus={false}
                      onFocus={() => {
                        Keyboard.dismiss();
                        setActiveField('pDesc');
                      }}
                    />

                    <View style={{ height: 10 }} />

                    <PickerRow
                      label="Date created"
                      value={pDate}
                      onPress={() => {
                        setActiveField(null);
                        setTimePickerOpen(null);
                        setDatePickerOpen('p');
                      }}
                    />
                    <View style={{ height: 10 }} />

                    <PickerRow
                      label="Time"
                      value={pTime}
                      onPress={() => {
                        setActiveField(null);
                        setDatePickerOpen(null);
                        setTimePickerOpen('p');
                      }}
                    />
                  </>
                )}
              </ScrollView>

              <View style={[styles.addFooter, { paddingTop: footerPad, paddingBottom: footerPad }]}>
                <Btn
                  title="Add thought"
                  onPress={onSave}
                  w={isTiny ? 190 : 200}
                  disabled={tab === 'thoughts' ? !canSaveThought : !canSavePlace}
                />
              </View>

              {activeField ? (
                <Animated.View
                  style={{
                    marginTop: 8,
                    opacity: modalIn,
                    transform: [{ scale: keyboardScale }, { translateY: isSmall ? 2 : 0 }],
                    alignSelf: 'stretch',
                  }}
                >
                  <TinyKeyboard
                    onKey={applyKey}
                    onBackspace={backspace}
                    onSpace={space}
                    onEnter={enter}
                    onClose={closeCustomKeyboard}
                    containerWidth={modalW - 16 * 2}
                    isTiny={isTiny}
                  />
                </Animated.View>
              ) : null}
            </ImageBackground>
          </Animated.View>

          {datePickerOpen ? (
            <PickerSheet
              title="DATE"
              items={dateOptions}
              onPick={(v) => {
                if (datePickerOpen === 't') setTDate(v);
                else setPDate(v);
              }}
              onClose={() => setDatePickerOpen(null)}
            />
          ) : null}

          {timePickerOpen ? (
            <PickerSheet
              title="TIME"
              items={timeOptions}
              onPick={(v) => {
                if (timePickerOpen === 't') setTTime(v);
                else setPTime(v);
              }}
              onClose={() => setTimePickerOpen(null)}
            />
          ) : null}
        </View>
      </Modal>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },

  header: { paddingHorizontal: 18, paddingBottom: 8, flexDirection: 'row', alignItems: 'center' },
  headerSide: { width: 34 },
  close: { color: '#fff', fontSize: 26, fontWeight: '800' },
  headerTitle: { flex: 1, textAlign: 'center', color: '#fff', fontWeight: '900', letterSpacing: 0.6 },

  card: {
    marginTop: 14,
    borderRadius: 22,
    overflow: 'hidden',
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },

  emptyQuoteBox: {
    alignSelf: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(27,27,27,0.10)',
    marginTop: 8,
  },
  emptyQuoteText: { color: 'rgba(27,27,27,0.82)', fontWeight: '800' },

  newBadgeWrap: { position: 'absolute', right: 10, top: 8, zIndex: 5 },

  listTitle: { color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.4, fontSize: 13, marginTop: 6 },

  listItem: {
    marginTop: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(27,27,27,0.10)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  listItemNewest: { backgroundColor: 'rgba(255,255,255,0.68)', borderColor: 'rgba(27,27,27,0.16)' },

  itemTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  itemTitle: { color: '#1B1B1B', fontWeight: '900', fontSize: 13, flex: 1 },
  itemNew: {
    color: '#1B1B1B',
    fontWeight: '900',
    fontSize: 11,
    backgroundColor: 'rgba(0,0,0,0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  itemMeta: { color: 'rgba(27,27,27,0.70)', fontWeight: '900', fontSize: 11, marginTop: 4 },
  itemBody: { color: 'rgba(27,27,27,0.80)', fontWeight: '800', fontSize: 12, lineHeight: 16, marginTop: 6 },
  itemArrow: { color: 'rgba(27,27,27,0.55)', fontWeight: '900', fontSize: 22, marginLeft: 10 },

  btn: { height: 46, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.2 },

  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  modalCard: { borderRadius: 22, overflow: 'hidden', paddingTop: 14, paddingBottom: 14, paddingHorizontal: 16 },

  modalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  modalSide: { width: 28 },
  modalClose: { color: '#1B1B1B', fontSize: 22, fontWeight: '900' },
  modalTitle: { flex: 1, textAlign: 'center', color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.6 },

  detailTitle: { color: '#1B1B1B', fontWeight: '900', fontSize: 16, marginTop: 6 },
  detailMeta: { color: 'rgba(27,27,27,0.70)', fontWeight: '900', fontSize: 12, marginTop: 6 },
  detailPlaceName: { color: '#1B1B1B', fontWeight: '900', fontSize: 14 },
  detailBody: { color: 'rgba(27,27,27,0.82)', fontWeight: '800', fontSize: 13, lineHeight: 18 },

  chooseLabel: { marginTop: 6, color: 'rgba(27,27,27,0.7)', fontWeight: '900', fontSize: 12 },

  segRow: { marginTop: 8, flexDirection: 'row', gap: 10 },
  segBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(27,27,27,0.12)',
  },
  segBtnActive: { backgroundColor: 'rgba(255,255,255,0.65)', borderColor: 'rgba(27,27,27,0.22)' },
  segText: { color: 'rgba(27,27,27,0.7)', fontWeight: '900', fontSize: 12 },
  segTextActive: { color: '#1B1B1B' },

  input: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#1B1B1B',
    fontWeight: '800',
    fontSize: 13,
  },

  pickerRow: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(27,27,27,0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerLabel: { color: 'rgba(27,27,27,0.55)', fontWeight: '900', fontSize: 12 },
  pickerValue: { color: '#1B1B1B', fontWeight: '900', fontSize: 13 },

  addFooter: {
    marginTop: 8,
    alignItems: 'center',
  },

  sheetWrap: { position: 'absolute', left: 18, right: 18, bottom: 22, alignItems: 'center' },
  sheetCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 22,
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    maxHeight: 420,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  sheetClose: { color: '#1B1B1B', fontSize: 22, fontWeight: '900', width: 28 },
  sheetTitle: { flex: 1, textAlign: 'center', color: '#1B1B1B', fontWeight: '900', letterSpacing: 0.6 },

  sheetItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(27,27,27,0.08)',
    marginTop: 8,
  },
  sheetItemText: { color: '#1B1B1B', fontWeight: '900' },

  kWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(27,27,27,0.10)',
  },
  kTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  kTitle: { color: 'rgba(27,27,27,0.75)', fontWeight: '900', letterSpacing: 0.2 },
  kClose: { color: '#1B1B1B', fontWeight: '900', fontSize: 20 },

  kRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'nowrap',
  },
  kKey: {
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.60)',
    borderWidth: 1,
    borderColor: 'rgba(27,27,27,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kKeyText: { color: '#1B1B1B', fontWeight: '900', fontSize: 12 },
});
