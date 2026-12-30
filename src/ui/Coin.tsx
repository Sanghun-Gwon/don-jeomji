import { Image } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { C } from './theme';

const SMALL = require('../../assets/opening/coin-small.webp');

/** 엽전 로고: 오프닝 그림의 금박을 닮은 엽전 (design/coin/build.py). 작은 크기라 글자는 없다. */
export function Coin({ size = 34 }: { size?: number }) {
  return <Image source={SMALL} style={{ width: size, height: size }} accessible={false} />;
}

/** 버튼 안의 엽전 선화 */
export function CoinOutline({ size = 48, color = C.gold, stroke = 1.2 }: { size?: number; color?: string; stroke?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" accessible={false}>
      <Circle cx={20} cy={20} r={18} fill="none" stroke={color} strokeWidth={stroke} />
      <Circle cx={20} cy={20} r={13} fill="none" stroke={color} strokeWidth={stroke * 0.66} />
      <Rect x={15} y={15} width={10} height={10} fill="none" stroke={color} strokeWidth={stroke} />
    </Svg>
  );
}
