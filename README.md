# 🧀 치즈팟 (CheesePot)

> **네이버 치지직(CHZZK) 스트리머와 시청자가 함께 즐기는 실시간 인터랙티브 방송 스튜디오 웹 플랫폼**  
> 2026학년도 1학기 **IT융복합설계** 최종 성과발표 프로젝트 (일반 SW 트랙)

- **🌐 라이브 웹 서비스**: [https://cheesepot.vercel.app/](https://cheesepot.vercel.app/) *(PC / OBS 브라우저 환경 권장)*
- **📂 GitHub 리포지토리**: [https://github.com/littledemonline/cheesepot](https://github.com/littledemonline/cheesepot)

---

## 1. 📌 프로젝트 개요 및 기획 배경

### 기획 배경 (기존 환경의 문제점)
1. **기능의 파편화**: 방송 중 사용하는 투표, 룰렛, 그림퀴즈, 보드게임 기능이 각각 별도의 웹사이트로 분리되어 있어 화면 전환과 세팅이 번거로움
2. **플랫폼 생태계 공백**: 트위치(Twitch) 코리아 철수 이후 국내 방송 환경이 치지직 중심으로 재편되면서, 국내 플랫폼에 특화된 채팅 연동 참여 도구가 부족함
3. **높은 기술적 진입 장벽**: 채팅 자동화나 API 연동 기능은 개발 지식을 갖춘 일부 개인의 자체 제작 도구에 머물러 일반 스트리머가 접근하기 어려움

### 최종 개발 목표
- 별도 프로그램 설치나 개발 지식 없이, **치지직 OAuth 로그인 한 번으로 실시간 채팅·후원 연동과 다양한 참여형 콘텐츠를 통합 운영하는 올인원 웹 스튜디오** 구현 및 상용 배포

---

## 2. ✨ 주요 기능 (All-in-One 방송 스튜디오)

| 모듈 | 주요 기능 및 특징 |
| :--- | :--- |
| **🔐 치지직 OAuth & 채널 연동** | • 치지직 공식 OAuth 2.0 로그인 및 프로필 자동 연동<br>• 실시간 채팅 WebSocket(`kr-ss1.chat.naver.com`) 자동 연결 및 좀비 소켓 재연결 방지 |
| **🗳️ 시청자 투표 (`Vote`)** | • `!투표 [번호/항목]` 기반 채팅 투표 (1인 1표 제한) 및 치즈 후원 금액 비례 투표<br>• 실시간 득표수·점유율 게이지 바, 연장 가능한 타이머, 설정 모달 지원 |
| **🎡 시청자 룰렛 (`ViewerRoulette`)** | • 시청자가 `!투표 [항목]`으로 룰렛 조각을 직접 등록하는 참여형 룰렛<br>• 중복 입력 정책 3종(가중치 증가/별도 조각/중복 거부), 룰렛 보관함(최대 3개), 회전 중 입력 차단 |
| **🎯 투표 룰렛 (`VoteRoulette`)** | • 득표수·후원 치즈에 비례해 룰렛 부채꼴 면적(%)이 실시간 변동되는 가중치 룰렛<br>• **0표 항목 포함/제외 ON·OFF 토글**, `Cubic Ease-Out` 물리 감속 스핀, 회전 중 투표 차단 |
| **🎨 그림퀴즈 (`DrawingQuiz`)** | • HTML5 Canvas 드로잉(브러시·지우개·채우기·도형) 및 캔버스 이미지 새로고침 복구<br>• 단계별 초성 힌트(시작 시 글자수 비공개 → 단계별 공개), 채팅 자동 채점, 선착순 랭킹 및 최종 1등 축하 모달 |
| **🎮 미니게임 (`Gomoku` & `TicTacToe`)** | • **15×15 오목**: 국제 렌주룰 금수(3-3, 4-4, 장목) 판정 및 시청자 좌표 투표율(%) 뱃지<br>• **3×3 틱택토**: 선후공 랜덤 추첨, 20초 채팅 투표 착수(턴당 1인 1표), 승패·무승부 판정 및 전적 보존 |

---

## 3. 🏗️ 시스템 아키텍처 및 기술 스택

### 시스템 계층 구조

```mermaid
flowchart TB
    subgraph Client ["1. Client Layer (Web Studio / OBS)"]
        UI["React 19 + Vite SPA\n(로비 · 투표 · 룰렛 · 그림퀴즈 · 미니게임)"]
        Canvas["HTML5 Canvas 2D & Web Audio API\n(60FPS 가중치 룰렛 · 드로잉 · 0ms 효과음)"]
        Storage["Browser LocalStorage / SessionStorage\n(F5 새로고침 무중단 상태 복구)"]
    end

    subgraph Server ["2. Server Layer (Vercel Serverless Functions)"]
        API["API 프록시 엔드포인트 (/api/chzzk/*)\n- CORS 우회 및 OAuth Client Secret 보안 보호"]
    end

    subgraph External ["3. External Layer (NAVER CHZZK)"]
        OpenAPI["치지직 Open API & 라이브 정보 API"]
        WS["치지직 실시간 채팅 WebSocket\n(채팅 명령어 & 치즈 후원 실시간 수신)"]
    end

    UI <--> API
    UI <--> Storage
    UI --> Canvas
    API <--> OpenAPI
    UI <==>|ChatBridge| WS
```

### 사용 기술 스택 (Tech Stack)

| 영역 | 기술 스택 | 선정 이유 |
| :--- | :--- | :--- |
| **Frontend** | React 19.3, Vite 8.3, Tailwind CSS | 실시간 득표 변화에 따른 빠른 부분 렌더링 및 초고속 빌드(`~0.37s`) |
| **Graphics / Audio** | HTML5 Canvas 2D API, Web Audio API | 실시간 면적 변동 룰렛·드로잉 구현 및 로딩 지연 없는 즉각 효과음 생성 |
| **Backend / Proxy** | Node.js (Vercel Serverless Functions) | 유료 상시 서버 없이 API 비밀키 보안 유지 및 브라우저 CORS 차단 우회 |
| **Real-Time / Storage** | WebSocket, Web Storage (`LocalStorage`) | 실시간 채팅 지연 없는 수신 및 방송 중 F5 새로고침 시 진행 데이터 100% 복구 |
| **Deploy / CI·CD** | GitHub, Vercel | 푸시 기반 자동 빌드·배포 및 HTTPS 보안 도메인 운영 |

---

## 4. 🔌 백엔드 API 명세 요약 (`/api/chzzk/*`)

| Method | Endpoint | 주요 역할 |
| :---: | :--- | :--- |
| **POST** | `/api/chzzk/oauth-callback` | 치지직 OAuth 인증 코드를 Access Token으로 교환하고 스트리머 프로필 조회 |
| **POST** | `/api/chzzk/channel-info` | 채널 ID/URL 기반으로 최신 방송 상태 및 실시간 채팅 ID(`chatChannelId`) 조회 |
| **GET** | `/api/chzzk/chat-access-token` | 치지직 WebSocket 채팅 서버 접속에 필요한 1회용 채팅 토큰 발급 |

---

## 5. 📂 프로젝트 구조

```text
draw_roulette/
├── api/
│   └── chzzk/                    # Vercel Serverless API 프록시 함수
│       ├── oauth-callback.js     # OAuth 토큰 교환 & 프로필 조회
│       ├── channel-info.js       # 채널 메타데이터 & chatChannelId 조회
│       └── chat-access-token.js  # 실시간 채팅 WebSocket 접속 토큰 발급
├── public/                       # 정적 로고 및 UI 아이콘 에셋
├── src/
│   ├── components/
│   │   ├── Auth/                 # 치지직 OAuth 로그인 게이트
│   │   ├── Lobby/                # 메인 스튜디오 대시보드
│   │   ├── Vote/                 # 시청자 투표 스튜디오
│   │   ├── ViewerRoulette/       # 시청자 참여형 룰렛 (항목 등록 & 보관함)
│   │   ├── VoteRoulette/         # 득표·후원 가중치 반응형 룰렛 (0표 ON/OFF)
│   │   ├── DrawingQuiz/          # 실시간 캔버스 그림퀴즈 스튜디오
│   │   ├── MiniGames/            # 렌주룰 오목 & 3×3 틱택토
│   │   └── Header.jsx            # 상단 네비게이션 · 채팅 상태 · 사운드 제어
│   ├── services/
│   │   ├── chzzkAuth.js          # 치지직 인증 & 세션 관리 서비스
│   │   ├── chzzkChatClient.js    # 치지직 WebSocket 클라이언트 (자동 재연결)
│   │   └── chatBridge.js         # 전역 채팅 이벤트 중계 브릿지
│   ├── utils/
│   │   ├── soundEffects.js       # Web Audio API 절차적 효과음
│   │   ├── hangul.js             # 한글 초성 힌트 & 약어 정답 매칭 엔진
│   │   └── wordBank.js           # 그림퀴즈 주제별 단어 데이터
│   ├── App.jsx                   # 최상위 라우팅 및 실시간 채널 동기화
│   └── main.jsx
├── .env.example                  # 환경 변수 설정 템플릿
├── .gitignore                    # 보안 키(.env) 및 빌드 산출물 제외 설정
├── vercel.json                   # Vercel API 우선 라우팅 및 SPA 리라이트 설정
└── package.json
```

---

## 6. ⚙️ 로컬 실행 및 환경 설정

개발(로컬 테스트) 환경과 운영(Vercel) 환경을 분리하여 운영 중 키 충돌 없이 안전하게 개발 및 테스트할 수 있습니다.

### 1) 사전 설치 및 패키지 설치
```bash
npm install
```

### 2) 환경 변수 설정 (`.env`)
루트 디렉토리에 `.env` 파일을 생성하고 치지직 개발자 센터에서 발급받은 키를 입력합니다. (`.env.example` 참고)
```env
VITE_CHZZK_CLIENT_ID=your_client_id_here
CHZZK_CLIENT_SECRET=your_client_secret_here
```
> *※ 운영 배포 환경(`cheesepot.vercel.app`)에서는 Vercel 대시보드의 Environment Variables를 통해 별도 운영용 키를 안전하게 관리합니다.*

### 3) 개발 서버 실행 및 프로덕션 빌드
```bash
# 로컬 개발 서버 실행 (http://localhost:5173)
npm run dev

# 프로덕션 빌드 검증
npm run build
```

---

## 7. 📊 검증 및 성능 요약 (Test Case & Benchmarks)

- **기능 테스트 케이스 (`TC-F01` ~ `TC-F06`)**: OAuth 로그인 연동, 1인 1표 중복 차단, 0표 제외 가중치 룰렛, 그림퀴즈 채점 및 예외 처리, F5 상태 복구, 틱택토 투표 착수 등 **6/6 전 항목 통과 (100% Pass)**
- **OAuth 로그인 API 응답 속도 (실측)**: Chrome DevTools 기준 3회 측정 결과 `1.81s`(Cold Start) → `1.21s` → `1.01s` (**평균 `1.34s`**, 목표 3.0s 이내 충족)
- **빌드 및 런타임 성능**: Vite 프로덕션 빌드 `~370ms`, `Set` 기반 `O(1)` 중복 검증, `requestAnimationFrame` 기반 60FPS 캔버스 렌더링
