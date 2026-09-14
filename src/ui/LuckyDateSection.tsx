import { useState, useMemo } from 'react';
import type { ElementProfile } from '../domain/types';
import {
  scoreDateRange,
  getWeekRange,
  toDateInputStr,
  parseLocalDate,
  SCORE_LABEL,
  type DateRangeMode,
} from '../domain/luckyday/scoreDays';
import { ELEMENT_LABEL } from '../domain/constants';
import styles from './LuckyDateSection.module.css';

interface Props {
  profile: ElementProfile;
}

const today = new Date();
const todayStr = toDateInputStr(today);
const twoWeeksLater = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 13);
const twoWeeksLaterStr = toDateInputStr(twoWeeksLater);

const SCORE_STYLES = ['', styles.score1, styles.score2, styles.score3, styles.score4, styles.score5];

function starStr(score: number): string {
  return '★'.repeat(score) + '☆'.repeat(5 - score);
}

export default function LuckyDateSection({ profile }: Props) {
  const [mode, setMode] = useState<DateRangeMode>('this-week');
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(twoWeeksLaterStr);

  const rangeError = useMemo(() => {
    if (mode !== 'custom' || !customStart || !customEnd || customStart > customEnd) return null;
    const diff = Math.round(
      (parseLocalDate(customEnd).getTime() - parseLocalDate(customStart).getTime()) / 86_400_000,
    ) + 1;
    return diff > 31 ? '최대 31일까지 선택 가능합니다' : null;
  }, [mode, customStart, customEnd]);

  const days = useMemo(() => {
    if (mode === 'this-week') {
      const { start, end } = getWeekRange(0);
      return scoreDateRange(start, end, profile);
    }
    if (mode === 'next-week') {
      const { start, end } = getWeekRange(1);
      return scoreDateRange(start, end, profile);
    }
    if (!customStart || !customEnd || customStart > customEnd || rangeError) return [];
    return scoreDateRange(parseLocalDate(customStart), parseLocalDate(customEnd), profile);
  }, [mode, customStart, customEnd, rangeError, profile]);

  const modeLabel = (m: DateRangeMode) =>
    m === 'this-week' ? '이번 주' : m === 'next-week' ? '다음 주' : '직접 지정';

  return (
    <div className={styles.container}>
      <p className={styles.subtitle}>
        일간 {profile.dayGanKo}({ELEMENT_LABEL[profile.dayElement]}) 기준 구매 길일
      </p>

      <div className={styles.tabs}>
        {(['this-week', 'next-week', 'custom'] as DateRangeMode[]).map((m) => (
          <button
            key={m}
            className={`${styles.tab} ${mode === m ? styles.tabActive : ''}`}
            onClick={() => setMode(m)}
          >
            {modeLabel(m)}
          </button>
        ))}
      </div>

      {mode === 'custom' && (
        <div className={styles.dateInputs}>
          <input
            type="date"
            className={styles.dateInput}
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
          />
          <span className={styles.dateSep}>~</span>
          <input
            type="date"
            className={styles.dateInput}
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
          />
          {rangeError && <p className={styles.rangeError}>{rangeError}</p>}
        </div>
      )}

      <div className={styles.dayList}>
        {days.map((day) => (
          <div
            key={day.date.toISOString()}
            className={`${styles.dayRow} ${SCORE_STYLES[day.score] ?? ''}`}
          >
            <span className={styles.stars}>{starStr(day.score)}</span>
            <span className={styles.dayInfo}>
              <span className={styles.weekday}>{day.weekday}요일</span>
              <span className={styles.dateNum}>
                {day.date.getMonth() + 1}/{day.date.getDate()}
              </span>
            </span>
            <span className={styles.pillarInfo}>
              {day.pillar.ganKo}{day.pillar.zhiKo}
              <span className={styles.elementTag}>
                ({ELEMENT_LABEL[day.ganElement].slice(0, 1)})
              </span>
            </span>
            <span className={styles.scoreLabel}>{SCORE_LABEL[day.score]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
