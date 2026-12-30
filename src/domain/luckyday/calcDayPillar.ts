import {
  HEAVENLY_STEMS,
  HEAVENLY_STEMS_KO,
  EARTHLY_BRANCHES,
  EARTHLY_BRANCHES_KO,
} from '../constants';

export interface DayPillar {
  gan: string;
  zhi: string;
  ganKo: string;
  zhiKo: string;
}

// 2000-01-01 = 戊午 = 60갑자 54번째 (甲子=0 기준). ssaju(KASI) 결과와 교차 검증됨
const REF_UTC_DAYS = Math.floor(Date.UTC(2000, 0, 1) / 86_400_000);
const REF_INDEX = 54;

export function calcDayPillar(date: Date): DayPillar {
  const utcDays = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  const index = ((utcDays - REF_UTC_DAYS + REF_INDEX) % 60 + 60) % 60;
  return {
    gan: HEAVENLY_STEMS[index % 10],
    zhi: EARTHLY_BRANCHES[index % 12],
    ganKo: HEAVENLY_STEMS_KO[index % 10],
    zhiKo: EARTHLY_BRANCHES_KO[index % 12],
  };
}
