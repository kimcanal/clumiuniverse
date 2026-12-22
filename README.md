# CLUMI UNIVERSE

합정과 상수 사이 조용한 골목에 있는 디저트 카페 **클루미 유니버스**의 공식 웹사이트입니다. 삿포로 파르페, 벨기에 리에주 방식의 수제 와플, 파티시에 케이크와 엄선한 커피·티를 소개하고 픽업 주문과 매장 방문으로 연결합니다.

[![Live Site](https://img.shields.io/badge/Live-Netlify-00C7B7?logo=netlify&logoColor=white)](https://clumiuniverse.netlify.app/)
[![토스 메뉴 자동 동기화](https://github.com/kimcanal/clumiuniverse/actions/workflows/toss-menu-sync.yml/badge.svg)](https://github.com/kimcanal/clumiuniverse/actions/workflows/toss-menu-sync.yml)
![Stack](https://img.shields.io/badge/Stack-HTML%20%2F%20CSS%20%2F%20JavaScript-F7C948)

[![CLUMI UNIVERSE 웹사이트 화면](./docs/screenshots/home-desktop.webp)](https://clumiuniverse.netlify.app/)

> 합정과 상수 사이, 번잡한 홍대 레드로드를 벗어나 조용한 골목에서 따뜻한 위로와 작은 휴식을 전하는 감성 카페, 클루미 유니버스입니다. 날씨와 마음을 닮은 귀여운 캐릭터 스토리와 함께 매일 정성스럽게 준비하는 특별한 시그니처 디저트를 선보입니다.

네이버 지도에 등록된 소개 문구를 기준으로 파르페, 벨기에 리에주 방식의 수제 와플, 시즌 케이크, 와플 브런치의 특징을 페이지에 함께 보여줍니다.

## 주요 기능

- 토스오더 메뉴·가격·판매 상태·이미지·`인기`/`신규` 라벨 동기화
- 추천, 인기, 신규, 와플, 브런치, 커피, 디저트, 음료별 메뉴 탐색
- 네이버 지도 기반 매장 소개, 주소, 영업시간, 전화 연결
- 네이버 리뷰 하이라이트와 토스 픽업 주문 연결
- 게시일 기준 최신 Instagram 4개로 구성한 ‘클루미의 순간들’ 갤러리
- 메뉴 카드 가격 표시와 메뉴별 주문 버튼
- 키보드 메뉴 탭, 모바일 탐색 메뉴, 접근 가능한 이미지 확대 보기
- 데스크톱과 모바일에 대응하는 반응형 단일 페이지
- 반응형 WebP 이미지, 경량 메뉴 데이터, Netlify 장기 브라우저 캐시

## 데이터 운영 현황

| 데이터 | 원본 | 갱신 방식 | 주기 |
| --- | --- | --- | --- |
| 메뉴·가격·이미지 | [토스오더](https://store.tossplace.com/order/238090) | GitHub Actions 자동 동기화 | 매일 KST 06:00 + 수동 실행 |
| 추천 메뉴 | `data/featured.json` | 메뉴 ID를 직접 선택 | 필요할 때 |
| 숨김 메뉴 | `data/hidden-menu-items.json` | 노출하지 않을 메뉴 ID 관리 | 필요할 때 |
| 웹 표시용 메뉴 | `data/site-menu.json` | 원본 메뉴에서 자동 생성 | 메뉴 변경 시 |
| 매장 소개·영업시간 | [네이버 지도](https://naver.me/F9hNJomf) | `data/store-info.json` 수동 관리 | 정보 변경 시 |
| 리뷰 하이라이트 | 네이버 방문자 리뷰 | `data/reviews.json` 수동 관리 | 필요할 때 |
| Instagram | [@clumi.universe](https://www.instagram.com/clumi.universe/) | 게시일·링크·승인된 이미지를 한 명령으로 추가 | 새 게시물 반영 시 |

Instagram 계정 소유자의 API 권한이 없으므로 공개 페이지를 우회 스크래핑하지 않습니다. 대신 공개 게시물 URL과 승인된 이미지를 한 명령으로 추가하며, 사이트는 `data/instagram.json`을 게시일 기준으로 정렬해 최신 4개를 ‘클루미의 순간들’에 표시합니다. 프로필 상단 고정 게시물은 피드 노출 위치와 실제 게시일이 다를 수 있으므로 `publishedAt`을 최신 판단 기준으로 사용합니다.

## 토스 메뉴 동기화

```text
Toss Place 주문 데이터
        ↓
GitHub Actions · 매일 KST 06:00
        ↓
menu.json · menu.csv · 메뉴 이미지
        ↓
추천 ID 검증 · site-menu.json 생성
        ↓
main 브랜치 커밋
        ↓
Netlify 배포 (이미지가 바뀐 경우만)
```

메뉴 데이터만 바뀐 커밋은 Netlify 크레딧을 아끼기 위해 배포하지 않습니다(`netlify.toml`의 `ignore`). 대신 사이트와 주문 함수가 GitHub의 `main` 브랜치에서 최신 메뉴를 직접 읽습니다. 메뉴 이미지가 추가·삭제되면 평소처럼 배포합니다.

동기화 스크립트는 메뉴의 실제 내용이 바뀐 경우에만 파일을 갱신합니다. 실행 시각이나 매장 영업 상태만 달라졌다면 커밋과 불필요한 Netlify 재배포를 만들지 않습니다.

수동으로 최신 메뉴를 받으려면 다음 명령을 실행합니다.

```bash
node scripts/fetch-toss-menu.mjs
node scripts/generate-site-data.mjs
```

이미지 다운로드 없이 데이터만 확인할 수도 있습니다.

```bash
node scripts/fetch-toss-menu.mjs --no-images
```

> 현재 스크립트는 토스오더 주문 페이지가 사용하는 공개 응답을 읽습니다. 토스 측 응답 형식이 바뀌면 스크립트 수정이 필요할 수 있습니다.

### 대표 메뉴 바꾸기

대표 메뉴는 `data/featured.json`에 적힌 메뉴 ID 순서대로 표시됩니다. 메뉴 ID는 `data/tossplace-menu/238090/menu.json`의 `items[].id`를 사용합니다.

```bash
node scripts/update-menu.mjs
```

검증만 하고 메뉴 선택과 배포를 건너뛰려면 다음처럼 실행합니다.

```bash
node scripts/update-menu.mjs --no-fetch --keep --no-deploy
```

`인기`와 `신규` 탭은 토스 메뉴의 `labels` 값을 자동으로 읽습니다. 소스, 옵션, 굿즈처럼 홈페이지 메뉴 카드에 어울리지 않는 항목은 `data/hidden-menu-items.json`에 ID를 추가해 숨깁니다.

`generate-site-data.mjs`는 추천 메뉴 ID와 로컬 이미지 경로를 검증한 뒤, 메뉴 이미지를 최대 720px WebP로 최적화하고 웹 화면에서 사용하지 않는 가격·옵션·해시·원본 응답 필드를 제거한 `data/site-menu.json`을 만듭니다. 추천 ID가 최신 메뉴에서 사라지거나 최적화 이미지가 누락되면 자동 배포를 중단합니다. 로컬 실행에는 `cwebp`가 필요하며 macOS에서는 `brew install webp`로 설치할 수 있습니다. 기존 이미지까지 새 설정으로 다시 만들 때는 `node scripts/generate-site-data.mjs --force-images`를 실행합니다.

## 외국인 픽업 프리오더 (`/order`)

> ⚠️ **실험적 서비스입니다.** 카카오 실제 연동 전 dry-run 단계입니다. 손님·직원 화면 모두에 이 사실을 안내하는 배너를 넣어두었습니다. 운영하면서 문제가 보이면 언제든 되돌릴 수 있는 범위로 유지하세요.

Toss Place 주문(`store.tossplace.com/order/238090`)은 카카오 로그인이 필수라, 구글맵을 보고 찾아온 외국인 관광객이 주문을 못 하는 문제가 있습니다. `/order`는 이를 우회하기 위한 영문 전용 프리오더 페이지입니다.

```text
방문자가 /order에서 장바구니 구성 · 폼 제출
        ↓
netlify/functions/submit-order.mjs
        ↓
(다음 단계) 가게 전용 카카오 계정으로 "나에게 보내기"
        ↓
손님이 매장 방문 후 카드 단말기로 결제
```

- 메뉴 데이터는 `data/order-menu.json`으로, `scripts/generate-site-data.mjs`의 `buildOrderMenu()`가 `data/site-menu.json`과 같은 소스에서 만들지만 가격·옵션(`optionSets`)·영문 텍스트를 그대로 보존합니다. 두 파일 모두 `node scripts/generate-site-data.mjs` 한 번으로 함께 생성/검증됩니다.
- 옵션이 있는 메뉴(예: "내맘대로 브런치")는 카드에서 옵션을 고른 뒤 담을 수 있습니다. 화면에 표시되는 합계는 **예상 금액**이며, 실제 결제 금액은 매장에서 확정합니다.
- **현재는 dry-run 상태**입니다. `netlify/functions/submit-order.mjs`는 주문을 검증만 하고, 실제로는 어디에도 전송하지 않습니다. 대신 카카오 "나에게 보내기" API에 실제로 보낼 요청 파라미터(`wouldSend.tokenRequest`, `wouldSend.messageRequest`)를 그대로 응답에 담아 반환합니다. 주문 완료 화면의 "Debug" 아코디언에서 확인할 수 있습니다.
- 실제 연동 절차: 가게 전용 카카오 계정 생성 → 카운터에 상시 거치할 공기계에 로그인 → `developers.kakao.com`에 앱 등록, "카카오 로그인" 활성화 + `talk_message` 스코프 추가, 그 계정을 테스트 사용자로 등록 → `node scripts/kakao-get-refresh-token.mjs --client-id <REST API 키> --redirect-uri <등록한 Redirect URI>`로 로그인 URL 생성 → 브라우저에서 승인 후 리다이렉트된 URL의 `code`를 복사해 같은 명령에 `--code <code>`로 재실행 → 출력된 `refresh_token`을 Netlify 환경변수(`KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET`, `KAKAO_REFRESH_TOKEN`)로 등록. 세 값이 모두 설정되면 같은 함수가 자동으로 실제 전송 모드로 전환됩니다.
- 카카오 refresh token은 영구적이지 않을 수 있어, 연동 이후에도 주기적인 재인증이 필요할 수 있습니다.

### 주문 내역 확인 (`/order/orders`)

카카오 연동 여부와 무관하게, 제출된 모든 주문은 [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/)(`orders` 스토어)에 저장됩니다. `@netlify/blobs`가 이 저장소의 첫 npm 의존성이며, `npm install`로 설치합니다.

- 손님은 주문 제출 직후 화면에서 자신이 담은 항목·옵션·합계가 담긴 영수증을 바로 확인할 수 있고, 같은 브라우저 탭에서는 새로고침해도 "View my last order" 버튼으로 다시 볼 수 있습니다(`sessionStorage` 기준, 다른 기기·탭에는 남지 않습니다).
- 직원은 `/order/orders`에서 최근 주문 목록(제출시각/주문번호/이름/연락처/픽업시간/아이템/합계/카카오 전송 상태)을 확인할 수 있습니다. 이 화면은 고객 개인정보를 담고 있으므로, Netlify 환경변수 `ORDERS_VIEW_KEY`(공유 암호)를 설정해야 열립니다 — **설정 전에는 누구도 조회할 수 없습니다.** 직원은 이 암호를 한 번 입력하면 같은 브라우저에 저장되어 다음부터 재입력하지 않아도 됩니다.
- 각 주문에는 **Completed 체크박스**와 **Delete 버튼**이 있어, 준비가 끝난 주문을 표시하거나 잘못 들어온/처리된 주문을 목록에서 지울 수 있습니다(`netlify/functions/update-order.mjs`, 같은 `ORDERS_VIEW_KEY`로 보호).
- 손님이 고른 항목은 영어로 제출되지만, 직원이 보는 화면(카카오 메시지, `/order/orders`)에는 **한국어 메뉴명이 먼저** 표시되고 손님이 고른 영어명은 괄호로 함께 보여줍니다 (예: "내맘대로 브런치(Basic waffle) (Build Your Own Brunch)"). 옵션 선택지도 동일합니다. 손님용 화면(주문 페이지, 영수증)은 계속 영어 우선으로 표시됩니다.
- 이 화면은 로그인 시스템이 아니라 공유 암호 하나로만 보호되는 수준입니다. URL과 암호를 아는 사람만 접근할 수 있는 정도의 보호이니, 암호는 직원들에게만 구두로 공유하세요.

### 새 주문 알림 (Web Push)

`/order/orders`에서 "🔔 Enable notifications for new orders" 버튼을 누르면, 새 주문이 들어오는 그 순간 해당 기기에 브라우저 알림이 뜹니다. 폴링이 아니라 **[Web Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)를 이용한 트리거 기반**이라 평소엔 함수 호출이 전혀 없고, 실제로 주문이 들어올 때만 서버가 구독된 기기로 직접 알림을 보냅니다. 카카오 "나에게 보내기"는 이 알림을 못 준다는 게 확인되어(다른 사람이 보낸 메시지와 달리 팝업/소리 알림이 뜨지 않음) 이 방식으로 대체했습니다.

- 1회성 설정: `node scripts/generate-vapid-keys.mjs`로 VAPID 키 쌍을 생성한 뒤, `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT`(예: `mailto:you@example.com`)를 Netlify 환경변수로 등록합니다. 세 값이 없으면 알림 기능은 조용히 비활성 상태로 남습니다(주문 접수 자체엔 영향 없음).
- 구독 정보는 `netlify/functions/subscribe-push.mjs`가 Netlify Blobs(`push-subscriptions` 스토어)에 저장하고, `submit-order.mjs`가 주문마다 `web-push` 패키지로 구독된 모든 기기에 알림을 전송합니다. 구독이 만료/취소된 기기는 전송 실패(404/410) 시 자동으로 정리됩니다.
- `order/sw.js`가 알림 수신·클릭(주문 페이지로 포커스 이동)을 처리하는 Service Worker입니다. `/order/` 범위에만 등록되어 메인 사이트에는 영향이 없습니다.
- 이 저장소 두 번째 npm 의존성으로 `web-push`가 추가되었습니다.
- 카카오 연동은 이제 필수가 아니라 **선택적인 기록용**입니다. 끄고 싶으면 `KAKAO_*` 환경변수 3개만 지우면 자동으로 dry-run 모드로 돌아갑니다.

**브라우저 호환성 (직접 확인됨)**

| 브라우저 | 결과 |
| --- | --- |
| Safari (Mac) | ✅ 정상 동작 |
| Samsung Internet (Android) | ✅ 정상 동작 |
| 네이버 웨일 (Whale) | ❌ 구독(subscribe)은 성공하지만 실제 알림이 오지 않음 |

웨일은 Chromium 기반이지만 구글 정식 라이선스 없이 자체 개발되어, 푸시 배송에 필요한 "푸시 서비스"(크롬은 구글 FCM 사용)가 제대로 구현되어 있지 않은 것으로 보입니다. 저희 코드로 고칠 수 있는 부분이 아니므로, **주문 알림을 받을 기기(카운터 공기계 등)는 웨일이 아닌 Chrome/Edge/Safari/Samsung Internet 중 하나를 사용하세요.**

## 매장 정보와 Instagram 수정

매장 소개, 주소, 영업시간, 전화번호와 네이버 지도 링크는 `data/store-info.json`에서 관리합니다.

- 화면용 영업시간: `hours.weekday`, `hours.weekend`, `hours.note`
- 오늘 영업 상태 계산: `businessHours.weekday`, `businessHours.weekend`
- 네이버 지도 링크: `links.naverMap`
- 네이버 지도 기준 소개 문구: `description`, `signatureMenus`, `closingMessage`

`businessHours`는 `HH:MM` 형식으로 입력합니다.

계정 소유자의 토큰 없이 Instagram 피드를 안정적으로 자동 수집하는 공식 방법은 없습니다. 공개 HTML 스크래핑은 로그인·차단·마크업 변경에 취약하므로 운영 자동화로 사용하지 않습니다. 새 게시물 이미지 한 장을 내려받은 뒤 다음 명령으로 추가할 수 있습니다.

```bash
node scripts/update-instagram.mjs \
  --url "https://www.instagram.com/p/게시물코드/" \
  --image "/내려받은/사진.jpg" \
  --caption "카드에 표시할 짧은 문장" \
  --date "2026-07-17" \
  --alt "사진의 내용을 설명하는 대체 텍스트"
```

명령은 게시물 또는 릴스 URL을 정규화하고 이미지를 WebP로 최적화해 `assets/instagram/`에 저장합니다. 이후 `publishedAt` 최신순으로 정렬해 최근 4개만 유지합니다. `--alt`를 생략하면 카드 캡션을 대체 텍스트로 사용합니다. 사이트는 이 파일을 읽고, 로드에 실패할 경우 HTML에 포함된 동일한 최신 4개를 그대로 보여줍니다.

## 화면 구성과 참고 방향

현재 정보 순서는 **Hero(카페 전경) → Menu(대표 음식) → About(캐릭터) → Moments(최신 Instagram) → Reviews → Visit**입니다. 방문자가 먼저 장소와 대표 메뉴를 확인한 뒤, 최신 게시물로 요즘의 메뉴·캐릭터·공간을 둘러보도록 구성했습니다. 별도 Instagram 섹션을 중복 운영하지 않고 ‘클루미의 순간들’이 `data/instagram.json`을 직접 사용합니다.

비교할 만한 카페 사이트는 다음과 같습니다.

- [Blue Bottle Coffee](https://bluebottlecoffee.com/): 상품과 매장 탐색을 우선하는 명확한 정보 구조
- [TERAROSA](https://terarosa.com/): 브랜드 이야기, 공간, 상품을 함께 보여주는 편집형 구성
- [Anthracite Coffee](https://anthracitecoffee.com/): 절제된 비주얼과 브랜드 중심의 표현

클루미 유니버스는 대형 브랜드처럼 상품군을 넓히기보다 **카페 전경 → 대표 디저트 → 캐릭터 → 공간 → 방문/픽업**의 짧은 전환 경로를 유지하는 편이 적합합니다. 같은 성격의 사진을 연속 배치하기보다 음식, 캐릭터, 공간을 교차해 화면 리듬을 만듭니다.

## 로컬 실행

별도 빌드나 패키지 설치가 필요하지 않은 정적 사이트입니다.

```bash
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000`을 열면 됩니다. `file://`로 직접 열면 JSON `fetch`가 차단될 수 있으므로 로컬 서버를 사용합니다.

배포 전 데이터와 HTML 연결 상태를 확인하려면 다음 명령을 실행합니다.

```bash
node scripts/generate-site-data.mjs --check
node scripts/validate-site.mjs
```

## 배포

프로덕션 주소는 <https://clumiuniverse.netlify.app/>입니다. `main` 브랜치가 갱신되면 Netlify가 저장소 루트를 정적 자산으로 자동 배포합니다.

`_headers`는 브라우저와 Netlify CDN 캐시를 따로 제어합니다. 일반 이미지는 브라우저에서 하루, Netlify 엣지에서 1년간 캐시하고, 콘텐츠 해시가 포함된 토스 메뉴 이미지는 양쪽에서 1년간 캐시합니다. 메뉴·Instagram JSON은 브라우저가 항상 재검증하되 Netlify 엣지에서는 5분간 보관해 원본 요청을 줄입니다. HTML은 엣지에서 1분만 보관합니다. 첫 화면의 Hero 이미지만 우선 다운로드하고 나머지 이미지는 화면에 가까워질 때 내려받습니다.

`Cache-Control`은 방문자 브라우저용이고 `Netlify-CDN-Cache-Control`은 Netlify의 전 세계 엣지 캐시 전용입니다. 따라서 이 설정은 클라이언트 캐시만 사용하는 구성이 아닙니다. 같은 경로로 교체될 수 있는 일반 이미지는 브라우저에 `immutable`로 고정하지 않아 다음 배포 내용을 정상적으로 받을 수 있게 했습니다.

```bash
git status
git add <변경한 파일>
git commit -m "update: 변경 내용"
git push origin main
```

## 프로젝트 구조

```text
clumiuniverse/
├── .github/workflows/
│   ├── site-checks.yml
│   └── toss-menu-sync.yml
├── docs/screenshots/
├── index.html
├── styles.css
├── netlify.toml
├── package.json
├── order/
│   ├── index.html
│   ├── orders.html
│   ├── order.css
│   └── sw.js
├── netlify/functions/
│   ├── submit-order.mjs
│   ├── list-orders.mjs
│   ├── update-order.mjs
│   ├── subscribe-push.mjs
│   └── vapid-public-key.mjs
├── assets/
│   ├── clumi-logo.svg
│   ├── bg/
│   ├── characters/
│   └── instagram/
├── data/
│   ├── featured.json
│   ├── hidden-menu-items.json
│   ├── instagram.json
│   ├── order-menu.json
│   ├── reviews.json
│   ├── site-menu.json
│   ├── store-info.json
│   └── tossplace-menu/238090/
│       ├── menu.json
│       ├── menu.csv
│       ├── state.json
│       └── images/
└── scripts/
    ├── config.mjs
    ├── fetch-toss-menu.mjs
    ├── generate-site-data.mjs
    ├── generate-vapid-keys.mjs
    ├── kakao-get-refresh-token.mjs
    ├── update-instagram.mjs
    ├── update-menu.mjs
    └── validate-site.mjs
```
