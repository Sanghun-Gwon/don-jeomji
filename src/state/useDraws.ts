import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import bundled from '@/data/draws.json';
import { decodeDraws, type Draw } from '@/domain/records/records';

/** GitHub Actions가 매주 갱신하는 파일. 서버로 옮기면 이 주소만 바꾼다. */
const DRAWS_URL = 'https://raw.githubusercontent.com/Sanghun-Gwon/don-jeomji/main/src/data/draws.json';
const CACHE_KEY = 'don-jeomji/draws';
const TIMEOUT_MS = 10_000;

/** 앱에 든 회차에 이미 받은 회차를 더한 것. 화면을 다시 열어도 남는다. */
let known = decodeDraws(bundled);

const add = (raw: string) => {
  known = new Map([...known, ...decodeDraws(JSON.parse(raw))]);
};

async function download() {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(DRAWS_URL, { signal: abort.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = await res.text();
    add(raw);
    AsyncStorage.setItem(CACHE_KEY, raw).catch(() => {});
  } finally {
    clearTimeout(timer);
  }
}

/** needed 회차까지의 당첨번호. 갖고 있지 않을 때만 인터넷에서 받는다. */
export function useDraws(needed: number): { draws: Map<number, Draw>; state: 'idle' | 'loading' | 'failed'; refresh: () => void } {
  const [draws, setDraws] = useState(known);
  const [state, setState] = useState<'idle' | 'loading' | 'failed'>('idle');

  const refresh = useCallback(async () => {
    setState('loading');
    try {
      await download();
      setState('idle');
    } catch {
      setState('failed');
    }
    setDraws(known);
  }, []);

  useEffect(() => {
    if (known.has(needed)) return;
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => raw && add(raw))
      .catch(() => {})
      .then(() => (known.has(needed) ? setDraws(known) : refresh()));
  }, [needed, refresh]);

  return { draws, state, refresh };
}
