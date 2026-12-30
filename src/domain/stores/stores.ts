import { bearing, cardinalOf, distanceKm, windName, type Cardinal, type LatLng } from './geo';

/** 로또 판매점 한 곳 */
export interface LottoStore extends LatLng {
  name: string;
  address: string;
  /** 1등을 낸 횟수 (자료에 있는 회차만) */
  wins: number;
  /** 가장 최근에 1등을 낸 회차. 없으면 null */
  lastWin: number | null;
}

/** 앱에 넣는 자료 파일의 모양. 용량을 줄이려고 판매점은 배열로 담는다. */
export interface StoreFile {
  /** 자료 기준일 (YYYY-MM-DD) */
  asOf: string;
  /** 1등 이력이 있는 첫 회차와 마지막 회차 */
  winRounds: [number, number] | null;
  /** [상호, 주소, 위도, 경도, 1등 횟수, 최근 1등 회차(없으면 0)] */
  stores: [string, string, number, number, number, number][];
}

export interface StoreData {
  asOf: string;
  winRounds: [number, number] | null;
  stores: LottoStore[];
}

export function decodeStores(file: StoreFile): StoreData {
  return {
    asOf: file.asOf,
    winRounds: file.winRounds,
    stores: file.stores.map(([name, address, lat, lng, wins, lastWin]) => ({
      name, address, lat, lng, wins, lastWin: lastWin || null,
    })),
  };
}

export interface FoundStore extends LottoStore {
  km: number;
  bearing: number;
  /** 여덟 방위 이름 */
  wind: string;
  /** 이번 주 길한 방향에 있는지 */
  lucky: boolean;
}

/** 처음 찾는 반경. 한 곳도 없으면 다음 반경으로 넓힌다. */
export const RADII_KM = [2, 5, 10, 30] as const;

/**
 * 기준 위치에서 길한 방향의 판매점을 가까운 순으로 먼저, 나머지를 가까운 순으로 뒤에 놓는다.
 * 1등 이력은 순서에 쓰지 않는다 (당첨 확률과 관계없다).
 * direction이 null이면 '가까운 곳'이 길한 경우라 거리만 본다.
 */
function arrange(origin: LatLng, stores: LottoStore[], direction: Cardinal | null): FoundStore[] {
  return stores
    .map((s) => {
      const deg = bearing(origin, s);
      return { ...s, km: distanceKm(origin, s), bearing: deg, wind: windName(deg), lucky: direction === null || cardinalOf(deg) === direction };
    })
    .sort((a, b) => Number(b.lucky) - Number(a.lucky) || a.km - b.km);
}

/** 내 위치 둘레의 판매점. 길한 방향에 한 곳이라도 나올 때까지 반경을 넓힌다. */
export function nearbyStores(
  origin: LatLng, stores: LottoStore[], direction: Cardinal | null,
): { radiusKm: number; found: FoundStore[] } {
  const widest = RADII_KM[RADII_KM.length - 1];
  const all = arrange(origin, stores.filter((s) => distanceKm(origin, s) <= widest), direction);
  const radiusKm = RADII_KM.find((r) => all.some((s) => s.lucky && s.km <= r)) ?? widest;
  return { radiusKm, found: all.filter((s) => s.km <= radiusKm) };
}

export interface Region {
  sido: string;
  sigungu: string;
}

const SIDO: [RegExp, string][] = [
  [/^서울/, '서울'], [/^부산/, '부산'], [/^대구/, '대구'], [/^인천/, '인천'],
  [/^대전/, '대전'], [/^울산/, '울산'], [/^세종/, '세종'], [/^경기/, '경기'], [/^강원/, '강원'],
  [/^(충북|충청북)/, '충북'], [/^(충남|충청남)/, '충남'], [/^(전북|전라북)/, '전북'], 
  // 2026년에 합쳐진 전남광주통합특별시
  [/^(전남|전라남|광주)/, '전남광주'],
  [/^(경북|경상북)/, '경북'], [/^(경남|경상남)/, '경남'], [/^제주/, '제주'],
];

export const SIDO_NAMES = SIDO.map(([, name]) => name);

/** 주소에서 시/도와 시/군/구를 뽑는다. '성남시 분당구'처럼 구가 있는 시는 구까지 쓴다. */
export function regionOf(address: string): Region | null {
  const [first = '', second = '', third = ''] = address.trim().split(/\s+/);
  const sido = SIDO.find(([re]) => re.test(first))?.[1];
  if (!sido) return null;
  if (sido === '세종') return { sido, sigungu: '세종시' };
  if (!/[시군구]$/.test(second)) return null;
  return { sido, sigungu: /시$/.test(second) && /구$/.test(third) ? `${second} ${third}` : second };
}

/** 시/도별 시/군/구 목록 (가나다순) */
export function regionTree(stores: LottoStore[]): Map<string, string[]> {
  const sets = new Map<string, Set<string>>();
  for (const s of stores) {
    const r = regionOf(s.address);
    if (!r) continue;
    if (!sets.has(r.sido)) sets.set(r.sido, new Set());
    sets.get(r.sido)!.add(r.sigungu);
  }
  return new Map(
    SIDO_NAMES.filter((n) => sets.has(n)).map((n) => [n, [...sets.get(n)!].sort((a, b) => a.localeCompare(b, 'ko'))]),
  );
}

/** 고른 지역의 판매점. 방향은 그 지역 판매점들의 한가운데(위도·경도의 중앙값)에서 본다. */
export function regionStores(region: Region, stores: LottoStore[], direction: Cardinal | null): FoundStore[] {
  const inside = stores.filter((s) => {
    const r = regionOf(s.address);
    // 주소에 구가 빠진 곳이 있어 '부천시'만 고르면 부천시의 모든 구를 함께 보여 준다.
    return r?.sido === region.sido && (r.sigungu === region.sigungu || r.sigungu.startsWith(`${region.sigungu} `));
  });
  if (inside.length === 0) return [];
  return arrange({ lat: median(inside.map((s) => s.lat)), lng: median(inside.map((s) => s.lng)) }, inside, direction);
}

function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b);
  const mid = v.length >> 1;
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** "0.8km · 도보 약 12분". 걷는 시간은 직선거리를 시속 4km로 걸은 값이고, 2km가 넘으면 적지 않는다. */
export function distanceText(km: number): string {
  const dist = km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)}m` : `${km.toFixed(1)}km`;
  return km <= 2 ? `${dist} · 도보 약 ${Math.max(1, Math.round((km / 4) * 60))}분` : dist;
}

/** 네이버지도에서 이 판매점을 여는 주소. app은 앱, web은 앱이 없을 때 여는 웹. */
export function naverMapUrls(store: LottoStore): { app: string; web: string } {
  // 도로명과 건물번호까지만 넘겨야 건물이 찾아진다. 뒤에 붙은 층·호수·동 이름은 뺀다.
  const road = /^.*?(?:로|길|거리)\s+(?:지하\s*)?\d+(?:-\d+)?(?=[\s,(]|$)/.exec(store.address)?.[0];
  const address = road ?? store.address.replace(/\(.*$/, '').split(',')[0].trim();
  const name = encodeURIComponent(store.name);
  return {
    app: `nmap://place?lat=${store.lat}&lng=${store.lng}&name=${name}&appname=com.sanghungwon.donjeomji`,
    web: `https://map.naver.com/p/search/${encodeURIComponent(address)}`,
  };
}
