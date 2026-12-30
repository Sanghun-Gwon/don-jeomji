import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C } from './theme';

/** 엽전 로고: 둥근 하늘, 네모난 땅. 구멍으로 배경이 비친다 */
export function Coin({ size = 34, ring = true }: { size?: number; ring?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" accessible={false}>
      <Path d="M20 2a18 18 0 1 0 0 36a18 18 0 1 0 0-36zM14 14h12v12h-12z" fill={C.gold} fillRule="evenodd" />
      {ring && <Circle cx={20} cy={20} r={14.5} fill="none" stroke={C.goldDark} strokeWidth={1.2} />}
      {ring && <Rect x={14} y={14} width={12} height={12} fill="none" stroke={C.goldDark} strokeWidth={1.2} />}
    </Svg>
  );
}

/** 카드 뒷면, 버튼 안의 엽전 선화 */
export function CoinOutline({ size = 48, color = C.gold, stroke = 1.2 }: { size?: number; color?: string; stroke?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" accessible={false}>
      <Circle cx={20} cy={20} r={18} fill="none" stroke={color} strokeWidth={stroke} />
      <Circle cx={20} cy={20} r={13} fill="none" stroke={color} strokeWidth={stroke * 0.66} />
      <Rect x={15} y={15} width={10} height={10} fill="none" stroke={color} strokeWidth={stroke} />
    </Svg>
  );
}
