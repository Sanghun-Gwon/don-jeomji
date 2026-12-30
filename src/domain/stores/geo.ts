/** 위경도 계산. 반경 수십 km 안에서만 쓰므로 지구를 공으로 보고 계산한다. */

export interface LatLng {
  lat: number;
  lng: number;
}

/** 나침반 네 방위 */
export type Cardinal = 'north' | 'east' | 'south' | 'west';

const RAD = Math.PI / 180;
const EARTH_KM = 6371;
const CARDINALS: Cardinal[] = ['north', 'east', 'south', 'west'];
const WIND8 = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];

/** 두 지점의 직선거리 (km) */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = (b.lat - a.lat) * RAD;
  const dLng = (b.lng - a.lng) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** a에서 b를 바라보는 방위각 (북=0, 동=90, 0 이상 360 미만) */
export function bearing(a: LatLng, b: LatLng): number {
  const dLng = (b.lng - a.lng) * RAD;
  const y = Math.sin(dLng) * Math.cos(b.lat * RAD);
  const x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(dLng);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

/** 방위각이 속한 네 방위. 나침반을 90도씩 넷으로 나눈 부채꼴과 같다. */
export function cardinalOf(deg: number): Cardinal {
  return CARDINALS[Math.round(deg / 90) % 4];
}

/** 방위각의 여덟 방위 이름 */
export function windName(deg: number): string {
  return WIND8[Math.round(deg / 45) % 8];
}

/** 화면에 쓰는 방위 이름 → 네 방위. '가까운 곳'처럼 방위가 아니면 null */
export function cardinalFromKo(name: string): Cardinal | null {
  const i = ['북쪽', '동쪽', '남쪽', '서쪽'].indexOf(name);
  return i < 0 ? null : CARDINALS[i];
}
