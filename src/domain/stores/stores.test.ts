import { describe, expect, it } from 'vitest';
import { bearing, cardinalOf, distanceKm, windName } from './geo';
import file from '../../data/stores.json';
import { decodeStores, distanceText, naverMapUrls, nearbyStores, regionOf, regionStores, regionTree, type LottoStore, type StoreFile } from './stores';

const HERE = { lat: 37.55, lng: 126.92 };
const KM = 1 / 111.2; // 위도 1km

function at(name: string, north: number, east: number, wins = 0, address = '서울 마포구 월드컵로 1'): LottoStore {
  return {
    name, address, wins, lastWin: wins ? 1200 : null,
    lat: HERE.lat + north * KM, lng: HERE.lng + (east * KM) / Math.cos((HERE.lat * Math.PI) / 180),
  };
}

describe('거리와 방위', () => {
  it('서울시청에서 부산시청은 남동쪽으로 약 325km', () => {
    const seoul = { lat: 37.5663, lng: 126.9779 };
    const busan = { lat: 35.1798, lng: 129.075 };
    expect(distanceKm(seoul, busan)).toBeGreaterThan(320);
    expect(distanceKm(seoul, busan)).toBeLessThan(330);
    expect(windName(bearing(seoul, busan))).toBe('남동쪽');
  });
  it('네 방위와 북쪽 경계', () => {
    expect(cardinalOf(bearing(HERE, at('n', 1, 0)))).toBe('north');
    expect(cardinalOf(bearing(HERE, at('e', 0, 1)))).toBe('east');
    expect(cardinalOf(bearing(HERE, at('s', -1, 0)))).toBe('south');
    expect(cardinalOf(bearing(HERE, at('w', 0, -1)))).toBe('west');
    expect(cardinalOf(359)).toBe('north');
    expect(windName(340)).toBe('북쪽');
  });
});

describe('주변 판매점', () => {
  const near = at('가까운 남쪽', -0.3, 0, 5);
  const north1 = at('북쪽 1', 1.2, 0.1);
  const north2 = at('북쪽 2', 1.8, 0, 9);

  it('길한 방향이 먼저, 그 안에서는 1등 이력이 아니라 거리 순', () => {
    const { radiusKm, found } = nearbyStores(HERE, [near, north2, north1], 'north');
    expect(radiusKm).toBe(2);
    expect(found.map((s) => s.name)).toEqual(['북쪽 1', '북쪽 2', '가까운 남쪽']);
    expect(found.map((s) => s.lucky)).toEqual([true, true, false]);
  });
  it('길한 방향에 없으면 반경을 넓힌다', () => {
    const { radiusKm, found } = nearbyStores(HERE, [near, at('먼 동쪽', 0, 4)], 'east');
    expect(radiusKm).toBe(5);
    expect(found[0].name).toBe('먼 동쪽');
  });
  it('방향이 없으면(토 기운) 가까운 순', () => {
    expect(nearbyStores(HERE, [north1, near], null).found[0].name).toBe('가까운 남쪽');
  });
  it('30km 안에 없으면 빈 목록', () => {
    expect(nearbyStores(HERE, [at('멀리', 50, 0)], 'north').found).toEqual([]);
  });
});

describe('지역', () => {
  it('주소에서 시/도와 시/군/구', () => {
    expect(regionOf('서울특별시 마포구 월드컵로 1')).toEqual({ sido: '서울', sigungu: '마포구' });
    expect(regionOf('경기 성남시 분당구 판교로 1')).toEqual({ sido: '경기', sigungu: '성남시 분당구' });
    expect(regionOf('전북특별자치도 전주시 완산구 1')).toEqual({ sido: '전북', sigungu: '전주시 완산구' });
    expect(regionOf('충청남도 천안시 동남구 1')?.sido).toBe('충남');
    expect(regionOf('경기 광주시 경충대로 1')).toEqual({ sido: '경기', sigungu: '광주시' });
    expect(regionOf('세종특별자치시 한누리대로 1')).toEqual({ sido: '세종', sigungu: '세종시' });
    expect(regionOf('전남광주 북구 1')?.sido).toBe('전남광주');
    expect(regionOf('알 수 없음')).toBeNull();
  });
  it('고른 지역만, 지역 한가운데에서 본 방향으로', () => {
    const list = [at('북', 2, 0), at('중', 0, 0), at('남', -2, 0), at('딴 곳', 3, 0, 0, '서울 은평구 1')];
    expect(regionTree(list).get('서울')).toEqual(['마포구', '은평구']);
    const found = regionStores({ sido: '서울', sigungu: '마포구' }, list, 'south');
    expect(found).toHaveLength(3);
    expect(found[0].name).toBe('남');
  });
});

describe('표시', () => {
  it('거리와 걷는 시간', () => {
    expect(distanceText(0.284)).toBe('280m · 도보 약 4분');
    expect(distanceText(1.2)).toBe('1.2km · 도보 약 18분');
    expect(distanceText(4.2)).toBe('4.2km');
  });
  it('네이버지도 주소에서 층과 괄호를 뺀다', () => {
    const url = naverMapUrls(at('A&B 복권', 0, 0, 0, '서울 마포구 월드컵로 1, 1층 (서교동)'));
    expect(decodeURIComponent(url.web)).toBe('https://map.naver.com/p/search/서울 마포구 월드컵로 1');
    expect(url.app).toContain('name=A%26B%20%EB%B3%B5');
  });
  it('네이버지도 주소는 건물번호까지만', () => {
    const web = (a: string) => decodeURIComponent(naverMapUrls(at('가', 0, 0, 0, a)).web).split('/search/')[1];
    expect(web('서울 서대문구 신촌로 3-2 창천동')).toBe('서울 서대문구 신촌로 3-2');
    expect(web('경기 부천시 원미구 부천로90번길 52 B동 1층 101호(원미동)')).toBe('경기 부천시 원미구 부천로90번길 52');
    expect(web('충남 금산군 추부면 마전리 12, 1층')).toBe('충남 금산군 추부면 마전리 12');
  });
  it('자료 파일 풀기', () => {
    const d = decodeStores({ asOf: '2026-08-27', winRounds: null, stores: [['가', '서울 마포구 1', 37, 127, 0, 0]] });
    expect(d.stores[0].lastWin).toBeNull();
  });
});

describe('앱에 넣은 판매점 자료', () => {
  const data = decodeStores(file as unknown as StoreFile);
  it('모든 판매점에 지역과 국내 좌표가 있고 1등 이력의 앞뒤가 맞는다', () => {
    expect(data.stores.length).toBeGreaterThan(8000);
    const bad = data.stores.filter(
      (s) => !regionOf(s.address) || s.lat < 33 || s.lat > 39 || s.lng < 124 || s.lng > 132 || s.wins > 0 !== (s.lastWin !== null),
    );
    expect(bad).toEqual([]);
  });
});
