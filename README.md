# 🧀 치즈팟 (CheesePot)

> **네이버 치지직(CHZZK) 스트리머와 시청자가 함께 즐기는 실시간 인터랙티브 방송 스튜디오**

[![Live Demo](https://img.shields.io/badge/Live_Service-cheesepot.vercel.app-FFCC00?style=for-the-badge&logo=vercel&logoColor=000000)](https://cheesepot.vercel.app/)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=000000)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=FFFFFF)](https://vitejs.dev/)

🔗 **서비스 바로가기**: [https://cheesepot.vercel.app/](https://cheesepot.vercel.app/) *(PC 브라우저 및 OBS 방송 화면 권장)*

---

## ✨ 치즈팟 소개

**치즈팟(CheesePot)**은 별도의 프로그램 설치나 복잡한 설정 없이, **치지직 로그인 한 번으로 실시간 채팅·치즈 후원과 연동되는 올인원 방송 참여 플랫폼**입니다.

- **⚡ 원클릭 실시간 연동**: 치지직 공식 OAuth 2.0 로그인과 실시간 채팅 WebSocket을 통해 방송 중 시청자 채팅과 치즈 후원을 즉시 집계합니다.
- **🎨 OBS 최적화 다크 UI**: 방송 송출 화면에 자연스럽게 어울리는 다크 네이비 & 치즈 옐로우 테마와 Web Audio 기반 절차적 효과음을 제공합니다.
- **🔄 무중단 상태 복구**: 방송 중 실수로 새로고침(`F5`)을 하더라도 투표 현황, 룰렛 목록, 그림퀴즈 캔버스 및 게임 진행 상태가 안전하게 보존됩니다.

---

## 🎮 주요 콘텐츠 및 시청자 참여 방법

### 1. 🗳️ 시청자 투표 (`Vote`)
스트리머가 설정한 안건에 대해 시청자가 채팅이나 치즈 후원으로 투표하는 기능입니다.
- **참여 명령어**: `1`, `1번`, `!투표 1`, `!투표 [항목명]`
- **주요 기능**: 1인 1표 제한, 치즈 후원 금액 비례 복수 투표, 후원 전용 모드 ON/OFF, 실시간 득표 막대 그래프, 투표 시간 연장

### 2. 🎡 시청자 룰렛 (`Viewer Roulette`)
시청자들이 채팅으로 직접 룰렛 조각(항목)을 추가하여 추첨하는 참여형 룰렛입니다.
- **참여 명령어**: `!투표 [항목]`, `!룰렛 [항목]`, `!추가 [항목]`
- **주요 기능**: 1인 1회 등록 제한, 중복 입력 정책 3종(가중치 +1 / 별도 조각 추가 / 중복 거부), **룰렛 보관함(최대 3개 저장)**, 회전 중 입력 잠금

### 3. 🎯 투표 룰렛 (`Vote Roulette`)
등록된 후보들의 득표수와 후원 치즈에 비례해 **룰렛 부채꼴 면적(%)이 실시간으로 커지는 가중치 룰렛**입니다.
- **참여 명령어**: `1`, `!투표 1`, `!투표 [후보명]`
- **주요 기능**: `Cubic Ease-Out` 물리 감속 회전, **0표 항목 룰렛 포함/제외 ON·OFF 토글**, 회전 중 추가 투표 차단

### 4. 🎨 그림퀴즈 (`Drawing Quiz`)
스트리머가 캔버스에 그림을 그리고 시청자가 채팅으로 정답을 맞히는 실시간 퀴즈 스튜디오입니다.
- **참여 명령어**: `!정답 [단어]` 또는 정답 단어 직접 입력 *(모집 모드 시 `!정답 [제시어]`로 문제 제안 가능)*
- **주요 기능**: 브러시·지우개·채우기·도형 그리기 도구, 단계별 힌트 시스템, 약어/동의어 자동 정답 판정, **1명 즉시 통과 / 선착순 5명 순위전**, 라운드 종료 시 최종 우승자 축하 모달

### 5. ⚪⚫ 미니게임 허브 (`Gomoku` & `Tic-Tac-Toe`)
스트리머 1명과 시청자 전체가 채팅 투표로 대결하는 실시간 보드게임입니다.
- **15×15 렌주룰 오목**: 흑돌 금수(3-3, 4-4, 장목) 판정, `!투표 H8` 또는 `H8` 좌표 투표, 오목판 위 실시간 투표율(%) 뱃지 표시
- **3×3 틱택토**: 선후공 랜덤 추첨, 턴당 20초 시청자 투표 착수, 승패·무승부 판정 및 누적 전적 기록

---

## 🛠️ 기술 스택 및 구조

| 구분 | 사용 기술 |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, Tailwind CSS, Lucide Icons, Canvas Confetti |
| **Graphics & Audio** | HTML5 Canvas 2D API, Web Audio API |
| **Serverless Proxy** | Node.js (Vercel Serverless Functions) |
| **Real-Time & Storage** | Chzzk Chat WebSocket, Chzzk Open API, Web Storage (`LocalStorage` / `SessionStorage`) |
| **Hosting** | Vercel |

```text
draw_roulette/
├── api/
│   └── chzzk/                    # Vercel Serverless API 프록시
│       ├── oauth-callback.js     # OAuth 2.0 토큰 교환 및 프로필 조회
│       ├── channel-info.js       # 채널 정보 및 라이브 채팅방 ID 조회
│       └── chat-access-token.js  # 실시간 채팅 WebSocket 접속 토큰 발급
├── public/                       # 로고 및 UI 아이콘 에셋
├── src/
│   ├── components/               # Auth, Lobby, Vote, Roulette, DrawingQuiz, MiniGames
│   ├── services/                 # chzzkAuth, chzzkChatClient, chatBridge
│   ├── utils/                    # soundEffects(Web Audio), hangul(초성/약어), wordBank
│   ├── App.jsx                   # 라우팅 및 채널 세션 동기화
│   └── main.jsx
├── .env.example                  # 환경 변수 템플릿
├── vercel.json                   # API 라우팅 및 SPA 리라이트 설정
└── package.json
```

---

## 🚀 로컬 실행 및 배포 가이드

### 1. 저장소 클론 및 패키지 설치
```bash
git clone https://github.com/littledemonline/cheesepot.git
cd cheesepot
npm install
```

### 2. 환경 변수 설정
프로젝트 루트 경로에 `.env` 파일을 생성하고, [치지직 개발자 센터](https://developers.chzzk.naver.com/)에서 발급받은 애플리케이션 키를 입력합니다. (`.env.example` 참고)

```env
VITE_CHZZK_CLIENT_ID=your_client_id_here
CHZZK_CLIENT_SECRET=your_client_secret_here
```
> *로컬 개발 시에는 리디렉션 URL을 `http://localhost:5173/`으로 등록하고, Vercel 등 상용 배포 환경에서는 플랫폼의 **Environment Variables** 설정에 운영용 키를 등록해 사용하세요.*

### 3. 실행 및 빌드
```bash
# 로컬 개발 서버 실행 (http://localhost:5173)
npm run dev

# 프로덕션 빌드
npm run build
```

---

## 📌 안내사항
- 본 프로젝트는 네이버 치지직(CHZZK) 공식 서비스가 아닌, 치지직 오픈 API 및 웹 기술을 활용해 제작된 **서드파티 인터랙티브 웹 스튜디오**입니다.
- 라이브 서비스 접속: [https://cheesepot.vercel.app/](https://cheesepot.vercel.app/)
