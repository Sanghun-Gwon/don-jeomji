import type { ReactNode } from 'react';
import { ImageBackground, type StyleProp, type ViewStyle } from 'react-native';

const HANJI = require('../../assets/bg/paper.webp');

/** 오프닝 그림과 같은 한지 결이 있는 면. 둥근 모서리와 테두리는 style로 준다. */
export function Paper({ dim = 1, style, children }: { dim?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <ImageBackground source={HANJI} resizeMode="cover" imageStyle={{ opacity: dim }} style={[{ overflow: 'hidden' }, style]}>
      {children}
    </ImageBackground>
  );
}
