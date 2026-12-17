import { Redirect } from 'expo-router';
import { useStore } from '@/state/store';

/** 첫 실행이면 입력, 아니면 이번 주 점법 고르기(이미 골랐으면 그 점법 화면). */
export default function Index() {
  const { profile, week } = useStore();
  if (!profile) return <Redirect href="/input" />;
  if (week.method === 'saju') return <Redirect href="/saju" />;
  return <Redirect href="/choose" />;
}
