import Svg, { Path } from 'react-native-svg';

/** 네 갈래 별 */
export function StarGlyph() {
  return (
    <Svg width={16} height={16} viewBox="0 0 20 20" accessible={false}>
      <Path d="M10 1 L12 8 L19 10 L12 12 L10 19 L8 12 L1 10 L8 8 Z" fill="#c9a24a" />
    </Svg>
  );
}
