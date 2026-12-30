import type { ReactNode } from 'react';
import { ImageBackground, type StyleProp, type ViewStyle } from 'react-native';

const TEXTURE = {
  hanji: require('../../assets/bg/paper.webp'),
  saju: require('../../assets/bg/back-saju.webp'),
  star: require('../../assets/bg/back-star.webp'),
};

/** 오프닝 그림과 같은 한지 결이 있는 면. 둥근 모서리와 테두리는 style로 준다. */
export function Paper({ kind = 'hanji', dim = 1, style, children }: { kind?: keyof typeof TEXTURE; dim?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <ImageBackground source={TEXTURE[kind]} resizeMode="cover" imageStyle={{ opacity: dim }} style={[{ overflow: 'hidden' }, style]}>
      {children}
    </ImageBackground>
  );
}
