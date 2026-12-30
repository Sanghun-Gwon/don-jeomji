import { useEffect, useState } from 'react';
import { analyzeElements } from '@/domain/elements/analyze';
import { calcSaju } from '@/domain/saju/calcSaju';
import type { ElementProfile, SajuChart } from '@/domain/types';
import { sunSign, type SunSign } from '@/domain/zodiac/sunSign';
import { useStore } from './store';

export interface SajuData {
  chart: SajuChart;
  profile: ElementProfile;
  sign: SunSign;
}

/** 저장된 생년월일시로 사주 원국·오행·별자리를 계산한다 (기기 안에서만). */
export function useSaju(): { data: SajuData | null; error: string | null } {
  const { profile } = useStore();
  const [data, setData] = useState<SajuData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    calcSaju(profile)
      .then((chart) => {
        if (!alive) return;
        const { month, day } = chart.meta.solar;
        setData({ chart, profile: analyzeElements(chart), sign: sunSign(month, day) });
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : '사주를 계산하지 못했어요.'));
    return () => {
      alive = false;
    };
  }, [profile]);

  return { data, error };
}
