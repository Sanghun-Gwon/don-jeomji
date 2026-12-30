# 돈을점지

사주(와 곧 별자리)로 이번 주 로또 번호, 사기 좋은 날, 명당 방향을 점지해 주는 Expo 앱. 서버 없이 기기 안에서만 계산하고, 생년월일시는 휴대폰 밖으로 나가지 않습니다.

> 재미로 보는 운세입니다. 당첨 확률을 높이지 않습니다.

## 실행

```bash
npm install
npx expo start          # Expo Go 앱으로 QR 스캔 (안드로이드/iOS)
npx expo start --web    # 브라우저에서 확인
npm test                # 도메인 로직 테스트 (vitest)
npm run typecheck
```

## 구조

- `src/app/` 화면 (Expo Router): `choose` 점법 고르기(홈) → `input` 생년월일시(사주를 처음 고를 때만) → `saju` 이번 주 번호, `stores` 명당, `history` 기록
- `src/domain/` 순수 TS 로직: 사주(ssaju), 오행, 회차, 주간 번호, 길일, 별자리
- `src/ui/Opening.tsx` 앱을 열 때 나오는 오프닝 (배치는 `openingLayout.ts`, 엽전 로고와 아이콘 원본은 `design/opening/`)
- `src/ui/` 점지당 테마 컴포넌트, `src/state/` 기기 저장(AsyncStorage)

## 번호 규칙

- 오행 ↔ 번호: 끝자리 하도수 (1·6 水, 2·7 火, 3·8 木, 4·9 金, 5·0 土)
- 시드: 사주 여덟 글자 + 회차 + 조합 번호. 같은 사람, 같은 회차면 언제 열어도 같은 번호
- 가중치: 내 사주 오행 + 이번 주 기운(추첨일 토요일 일진의 천간) + 부족한 오행
- 길일·명당은 번호와 무관하게, 자동(랜덤)으로 살 때 참고하는 정보

웹앱(PWA) 시절 코드는 `v1.1` 커밋(ca71abe)에 있습니다. 기획은 `docs/`와 PRD v0.2를 참고하세요.
