import Svg, { Circle, G, Path, Polyline } from 'react-native-svg';
import { C } from './theme';

/** 카드 뒷면의 작은 별자리 */
export function StarCardArt() {
  const stars = [[10, 20, 1.6], [19, 14, 2], [26, 22, 1.6], [34, 17, 2.4], [40, 30, 1.6]];
  return (
    <Svg width={50} height={50} viewBox="0 0 50 50" accessible={false}>
      <Circle cx={25} cy={25} r={22} fill="none" stroke={C.gold} />
      <Polyline points="10,20 19,14 26,22 34,17 40,30" fill="none" stroke={C.gold} />
      <G fill={C.cream}>{stars.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} />)}</G>
    </Svg>
  );
}

/** 카드 앞면 위쪽의 네 갈래 별 */
export function StarGlyph() {
  return (
    <Svg width={16} height={16} viewBox="0 0 20 20" accessible={false}>
      <Path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#c9a24a" />
    </Svg>
  );
}
