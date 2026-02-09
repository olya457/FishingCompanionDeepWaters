import AsyncStorage from '@react-native-async-storage/async-storage';

export type FishKind = 0 | 1 | 2;
export type Wallet = { f0: number; f1: number; f2: number };

const KEY = 'fish_wallet_v1';

const clampInt = (n: number) => {
  const x = Number.isFinite(n) ? Math.floor(n) : 0;
  return Math.max(0, x);
};

export async function getWallet(): Promise<Wallet> {
  try {
    const s = await AsyncStorage.getItem(KEY);
    if (!s) return { f0: 0, f1: 0, f2: 0 };
    const p = JSON.parse(s) as Partial<Wallet>;
    return { f0: clampInt(p.f0 ?? 0), f1: clampInt(p.f1 ?? 0), f2: clampInt(p.f2 ?? 0) };
  } catch {
    return { f0: 0, f1: 0, f2: 0 };
  }
}

export async function setWallet(w: Wallet) {
  await AsyncStorage.setItem(KEY, JSON.stringify(w));
}

export async function addFish(kind: FishKind, delta: number) {
  const d = clampInt(delta);
  if (d <= 0) return;

  const w = await getWallet();
  const next =
    kind === 0 ? { ...w, f0: w.f0 + d } : kind === 1 ? { ...w, f1: w.f1 + d } : { ...w, f2: w.f2 + d };

  await setWallet(next);
}

export async function spendFish(kind: FishKind, cost: number): Promise<boolean> {
  const c = clampInt(cost);
  if (c <= 0) return true;

  const w = await getWallet();
  const has = kind === 0 ? w.f0 : kind === 1 ? w.f1 : w.f2;
  if (has < c) return false;

  const next =
    kind === 0 ? { ...w, f0: has - c } : kind === 1 ? { ...w, f1: has - c } : { ...w, f2: has - c };

  await setWallet(next);
  return true;
}
