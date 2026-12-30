import { Redirect } from 'expo-router';

/** 앱을 열면 언제나 홈(점법 고르기). 입력은 고른 점법에 필요할 때만 받는다. */
export default function Index() {
  return <Redirect href="/choose" />;
}
