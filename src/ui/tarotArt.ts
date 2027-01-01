import type { ImageSourcePropType } from 'react-native';

/** design/tarot/build.py가 만드는 파일. 직접 고치지 않는다. */

/** 그림이 있는 카드. 없는 카드는 BLANK 위에 글자를 얹는다 */
export const TAROT_ART: Record<number, ImageSourcePropType | undefined> = {
  0: require('../../assets/tarot/00.webp'),
  1: require('../../assets/tarot/01.webp'),
  2: require('../../assets/tarot/02.webp'),
  3: require('../../assets/tarot/03.webp'),
  4: require('../../assets/tarot/04.webp'),
  5: require('../../assets/tarot/05.webp'),
  6: require('../../assets/tarot/06.webp'),
  7: require('../../assets/tarot/07.webp'),
  8: require('../../assets/tarot/08.webp'),
  9: require('../../assets/tarot/09.webp'),
  10: require('../../assets/tarot/10.webp'),
  11: require('../../assets/tarot/11.webp'),
  12: require('../../assets/tarot/12.webp'),
  13: require('../../assets/tarot/13.webp'),
  14: require('../../assets/tarot/14.webp'),
  15: require('../../assets/tarot/15.webp'),
  16: require('../../assets/tarot/16.webp'),
  17: require('../../assets/tarot/17.webp'),
  18: require('../../assets/tarot/18.webp'),
  19: require('../../assets/tarot/19.webp'),
  20: require('../../assets/tarot/20.webp'),
  21: require('../../assets/tarot/21.webp'),
};
export const TAROT_BLANK: ImageSourcePropType | null = null;
export const TAROT_BACK: ImageSourcePropType = require('../../assets/tarot/back.webp');
