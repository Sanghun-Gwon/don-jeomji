import * as Location from 'expo-location';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import type { Cardinal, LatLng } from '@/domain/stores/geo';
import {
  decodeStores, nearbyStores, regionStores, regionTree, type FoundStore, type Region, type StoreData, type StoreFile,
} from '@/domain/stores/stores';
import { useStore } from './store';

/** 앱을 켜 둔 동안만 기억하는 위치. 저장하거나 밖으로 보내지 않는다. */
let lastPosition: LatLng | null = null;

export type LocateState = 'idle' | 'locating' | 'denied' | 'failed';

export interface StoreFinder {
  /** null이면 자료를 읽는 중 */
  data: StoreData | null;
  loadFailed: boolean;
  regions: Map<string, string[]>;
  region: Region | null;
  /** 어디를 기준으로 찾았는지. 아직 정하지 않았으면 null */
  mode: 'position' | 'region' | null;
  /** 내 위치 기준일 때 찾은 반경 */
  radiusKm: number | null;
  found: FoundStore[];
  locate: LocateState;
  useMyPosition: () => void;
  pickRegion: (r: Region) => void;
}

/** 와이파이·기지국으로 먼저 찾고, 신호가 없으면 GPS로 한 번 더 찾는다. */
async function currentPosition(): Promise<Location.LocationObject> {
  try {
    return await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch (e) {
    if (Platform.OS === 'web') throw e;
    const recent = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 }).catch(() => null);
    return recent ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
  }
}

/** 내 위치(또는 고른 지역)의 판매점을 길한 방향부터 찾는다. direction이 null이면 가까운 순. */
export function useStoreFinder(direction: Cardinal | null): StoreFinder {
  const { region, setRegion } = useStore();
  const [data, setData] = useState<StoreData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [position, setPosition] = useState<LatLng | null>(lastPosition);
  const [locate, setLocate] = useState<LocateState>('idle');

  useEffect(() => {
    let alive = true;
    // 판매점 자료는 커서 이 화면을 열 때만 읽는다.
    import('@/data/stores.json')
      .then((m) => alive && setData(decodeStores(m.default as unknown as StoreFile)))
      .catch(() => alive && setLoadFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const findPosition = useCallback(async () => {
    setLocate('locating');
    try {
      // 웹에서는 위치를 물을 때 브라우저가 직접 허락을 받는다.
      if (Platform.OS !== 'web' && !(await Location.requestForegroundPermissionsAsync()).granted) {
        setLocate('denied');
        return;
      }
      const { coords } = await currentPosition();
      lastPosition = { lat: coords.latitude, lng: coords.longitude };
      setPosition(lastPosition);
      setLocate('idle');
    } catch (e) {
      // 웹의 GeolocationPositionError: 1 = 허락하지 않음
      setLocate((e as { code?: unknown })?.code === 1 ? 'denied' : 'failed');
    }
  }, []);

  // 이미 허락한 사람에게는 다시 묻지 않고 바로 찾는다. 지역을 골라 둔 사람은 그 지역을 따른다.
  useEffect(() => {
    if (lastPosition || region) return;
    Location.getForegroundPermissionsAsync()
      .then((p) => (p.granted ? findPosition() : undefined))
      .catch(() => {});
    // 화면을 열 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const regions = useMemo(() => (data ? regionTree(data.stores) : new Map<string, string[]>()), [data]);

  const result = useMemo(() => {
    if (data && region) return { mode: 'region' as const, radiusKm: null, found: regionStores(region, data.stores, direction) };
    if (data && position) return { mode: 'position' as const, ...nearbyStores(position, data.stores, direction) };
    return { mode: null, radiusKm: null, found: [] };
  }, [data, region, position, direction]);

  return {
    data, loadFailed, regions, region, locate, ...result,
    useMyPosition: () => {
      setRegion(null);
      void findPosition();
    },
    pickRegion: (r) => {
      setLocate('idle');
      setRegion(r);
    },
  };
}
