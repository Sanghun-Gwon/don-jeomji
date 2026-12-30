import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import type { Cardinal } from '@/domain/stores/geo';
import type { FoundStore } from '@/domain/stores/stores';
import { C, F, TONE, type MethodTone } from './theme';

/** 네 부채꼴의 중심 방위각 (북=0) */
const SECTORS: { key: Cardinal; deg: number; x: number; y: number }[] = [
  { key: 'north', deg: 0, x: 120, y: 38 },
  { key: 'east', deg: 90, x: 198, y: 125 },
  { key: 'south', deg: 180, x: 120, y: 214 },
  { key: 'west', deg: 270, x: 42, y: 125 },
];

/** 가운데(반지름 30)와 방위 글자 사이, 점을 찍는 자리 */
const DOT_MIN = 37;
const DOT_MAX = 50;

function polar(deg: number, r: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [120 + r * Math.cos(a), 120 + r * Math.sin(a)];
}

function wedge(deg: number): string {
  const [x1, y1] = polar(deg - 45, 110);
  const [x2, y2] = polar(deg + 45, 110);
  return `M120 120 L${x1} ${y1} A110 110 0 0 1 ${x2} ${y2} Z`;
}

/** 시안의 방위 나침반. 길한 방향을 칠하고, 찾은 판매점을 방위와 거리에 맞춰 점으로 찍는다. */
export function Compass({
  labels, center, highlight, color, stores, tone, label,
}: {
  labels: Record<Cardinal, string>;
  center: string;
  /** null이면 가운데(가까운 곳)가 길하다 */
  highlight: Cardinal | null;
  color: string;
  stores: FoundStore[];
  tone: MethodTone;
  label: string;
}) {
  const far = Math.max(...stores.map((s) => s.km), 0.1);
  return (
    <View style={styles.wrap}>
      <Svg width={250} height={250} viewBox="0 0 240 240" accessibilityLabel={label}>
        <Circle cx={120} cy={120} r={116} fill="none" stroke={C.gold} />
        {SECTORS.map((s) => {
          const on = s.key === highlight;
          return (
            <Path key={s.key} d={wedge(s.deg)} fill={on ? color : 'rgba(242,230,204,0.06)'} stroke={on ? C.gold : 'rgba(217,178,95,0.5)'} />
          );
        })}
        <Circle cx={120} cy={120} r={30} fill={highlight ? TONE[tone].deep : color} stroke={C.gold} />
        {SECTORS.map((s) => {
          const on = s.key === highlight;
          return (
            <SvgText key={s.key} x={s.x} y={s.y} fontSize={on ? 18 : 15} fill={on ? '#ffffff' : C.hanji} opacity={on ? 1 : 0.75} textAnchor="middle" fontFamily={F.title}>
              {labels[s.key]}
            </SvgText>
          );
        })}
        <SvgText x={120} y={126} fontSize={16} fill={highlight ? C.gold : '#ffffff'} textAnchor="middle" fontFamily={F.title}>{center}</SvgText>
        {/* 가장 추천하는 곳이 맨 위에 오도록 거꾸로 그린다 */}
        {stores.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => {
          const [x, y] = polar(s.bearing, DOT_MIN + (DOT_MAX - DOT_MIN) * Math.min(1, s.km / far));
          return (
            <Circle key={i} cx={x} cy={y} r={i === 0 ? 5.5 : s.lucky ? 3.5 : 3} fill={i === 0 ? C.gold : s.lucky ? C.hanji : 'rgba(242,230,204,0.45)'} />
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignItems: 'center', marginTop: 14 } });
