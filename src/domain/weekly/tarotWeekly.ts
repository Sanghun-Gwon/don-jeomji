import { ELEMENT_HAN, ELEMENT_KO, numberToElement } from '../constants';
import { weightedDraw } from '../lotto/drawNumbers';
import { fnv1a_32, mulberry32 } from '../lotto/prng';
import { cardNumbers, PICKS, TAROT, type TarotCard } from '../tarot/cards';
import { ZODIAC_DIRECTION, ZODIAC_TO_FIVE } from '../zodiac/sunSign';

export interface TarotWeekly {
  /** 뽑은 순서대로 석 장 */
  cards: TarotCard[];
  /** 오름차순 여섯 수 */
  numbers: number[];
  /** 카드마다 제 수에서 고른 하나 (cards와 같은 순서) */
  own: number[];
  /** 번호 카드 아래 도장. 牌(카드의 수) 또는 오행 한자 */
  tags: string[];
  /** 번호를 고른 까닭 */
  body: string;
  /** '이번 주' 자리 카드의 원소가 가리키는 방향 */
  direction: string;
}

/** 엎어 놓을 순서로 섞은 22장의 카드 번호 */
export function shuffledDeck(seed: number): number[] {
  const rng = mulberry32(seed);
  const deck = TAROT.map((c) => c.id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** 저장해 둔 값이 서로 다른 카드 석 장인지 */
export function isTarotPicks(v: unknown): v is number[] {
  return Array.isArray(v) && v.length === PICKS && new Set(v).size === PICKS && v.every((id) => TAROT[id] !== undefined);
}

/**
 * 타로 점법의 이번 주 번호. 생일을 쓰지 않으며, 뽑은 석 장과 그 순서, 회차로만 정해진다.
 * - 셋: 카드마다 제 수(cardNumbers)에서 하나씩
 * - 셋: 나머지 수에서, 석 장의 원소에 이어진 오행에 힘을 실어 뽑는다
 */
export function tarotWeekly(picks: number[], round: number, variation = 0): TarotWeekly {
  const cards = picks.map((id) => TAROT[id]);
  const seed = fnv1a_32(`tarot|${picks.join('-')}|r:${round}|v:${variation}`);
  const rng = mulberry32(seed);
  const own = picks.map((id) => {
    const nums = cardNumbers(id);
    return nums[Math.floor(rng() * nums.length)];
  });
  const elements = cards.map((c) => ZODIAC_TO_FIVE[c.element]);
  const weight = (n: number) => 1 + 2 * elements.filter((el) => el === numberToElement(n)).length;
  const rest = weightedDraw(fnv1a_32(`${seed}|rest`), weight, { count: 6 - PICKS, exclude: own }).numbers;

  const five = [...new Set(elements)].map((el) => `${ELEMENT_KO[el]}(${ELEMENT_HAN[el]})`).join('·');
  const numbers = [...own, ...rest].sort((a, b) => a - b);
  return {
    cards,
    numbers,
    own,
    tags: numbers.map((n) => (own.includes(n) ? '牌' : ELEMENT_HAN[numberToElement(n)])),
    body:
      `카드마다 품은 수가 있어요. ${cards.map((c, i) => `${c.name} 카드에서 ${own[i]}`).join(', ')}, 이렇게 하나씩 꺼냈어요. ` +
      `나머지 ${rest.join('·')}, 이 세 수는 카드에 담긴 ${five} 기운에 힘을 실어 뽑았어요.`,
    direction: ZODIAC_DIRECTION[cards[PICKS - 1].element],
  };
}
