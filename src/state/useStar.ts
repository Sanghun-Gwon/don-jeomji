import type { Birthday } from '@/domain/weekly/starWeekly';
import { sunSign, type SunSign } from '@/domain/zodiac/sunSign';
import type { MethodTone } from '@/ui/theme';
import { useStore } from './store';
import { useSaju } from './useSaju';

/**
 * 별자리 점법의 생일. 따로 넣은 생일이 먼저고, 없으면 사주에 넣은 생년월일(음력은 양력으로 바꾼 날)을 쓴다.
 * loading: 사주의 생년월일을 양력으로 바꾸는 중.
 */
export function useStar(): { birthday: Birthday | null; sign: SunSign | null; loading: boolean } {
  const { birthday: own, profile } = useStore();
  const { data, error } = useSaju();
  const solar = data?.chart.meta.solar;
  const birthday = own ?? (profile && solar ? { month: solar.month, day: solar.day } : null);
  return {
    birthday,
    sign: birthday && sunSign(birthday.month, birthday.day),
    loading: !birthday && !!profile && !error,
  };
}

/** 명당·기록처럼 점법이 함께 쓰는 화면이 따를 점법 */
export function useMethod(): MethodTone {
  const { week, profile, birthday } = useStore();
  if (week.method === 'saju' || week.method === 'star') return week.method;
  return !profile && birthday ? 'star' : 'saju';
}
