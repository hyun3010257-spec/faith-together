# 우리, 믿음으로 잇다 · FAITH TOGETHER

서로를 알아가고, 함께 복음을 향해. 2027 전도폭발 청년 공동체를 위한 참여형 신앙 나눔 웹 앱입니다. 대면 모임에서 참가자는 자기 목소리로 나누고, 웹 앱에서 카드와 진행 상태를 공유합니다. 발언, 기도 제목, 오디오 녹음은 수집하지 않습니다.

**2026년 12월 5일(토) 오후 1시(한국 시간) 모임**에서 사용하려면 Firebase 연결과 GitHub Pages 게시를 먼저 진행하고, 공개 주소에 iPhone과 Android에서 각각 접속해 리허설을 하세요.

## 먼저 실행하기

Node.js 22.12 이상과 npm이 필요합니다. 에뮬레이터 사용 시 Java 21도 준비합니다.

```sh
npm ci
npm run dev
```

터미널에 표시되는 URL에서 개인 연습, 카드 미리보기, 환경설정을 사용할 수 있습니다. 실제 모임방 기능은 Firebase 환경변수를 넣거나 로컬 에뮬레이터를 실행하면 열립니다.

## Firebase 무료 프로젝트 설정

1. Firebase 콘솔에서 프로젝트를 만들고 Spark 요금제를 유지합니다. Google Analytics는 선택 사항입니다.
2. 프로젝트 개요에서 웹 앱을 추가하고 웹 설정의 `apiKey`, `authDomain`, `projectId`, `appId`를 확인합니다.
3. **Build → Authentication → 시작하기 → Sign-in method**에서 **Anonymous**를 활성화합니다.
4. **Build → Realtime Database → Create Database**에서 데이터베이스를 만들고 잠금 모드로 시작합니다. 데이터 화면에 표시되는 데이터베이스 URL 전체를 복사합니다. 지역에 따라 호스트 이름이 다릅니다.
5. Realtime Database의 **Rules** 탭에 이 프로젝트의 `database.rules.json` 전체를 붙여 넣고 **Publish**를 누릅니다. 로컬 CLI로 배포한다면 아래 명령을 사용합니다.
6. 로컬에서 운영 프로젝트에 연결하려면 `.env.example`을 `.env.local`로 복사하고 다섯 값을 채운 뒤 Vite를 다시 실행합니다. 공유 배포는 다음 절의 저장소 변수를 사용합니다.

```sh
npx firebase login
npx firebase deploy --only database --project 실제-프로젝트-ID
```

웹 설정값은 브라우저에 전달됩니다. 저장소와 환경변수에 서비스 계정 키, 관리용 토큰 또는 사용자 데이터를 넣지 마세요. 접근 권한은 익명 인증과 데이터베이스 보안 규칙으로 검사합니다. [Firebase 콘솔](https://console.firebase.google.com/) · [익명 인증](https://firebase.google.com/docs/auth/web/anonymous-auth) · [Realtime Database 설정](https://firebase.google.com/docs/database/web/start)

## GitHub Pages 무료 배포

1. GitHub Free 계정에 공개 저장소를 만들고, 이 폴더의 소스와 숨김 파일을 포함해 `main` 브랜치에 올립니다. 이미 저장소가 있으면 그 저장소를 사용해도 됩니다.
2. 저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정합니다.
3. **Settings → Secrets and variables → Actions → Variables**의 저장소 변수에 아래 항목을 등록합니다.

| 저장소 변수 | Firebase 값 |
|---|---|
| `VITE_FIREBASE_API_KEY` | 웹 앱 `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | 웹 앱 `authDomain` |
| `VITE_FIREBASE_DATABASE_URL` | Realtime Database URL 전체 |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | 웹 앱 `appId` |

4. **Actions → GitHub Pages → Run workflow**에서 `main`을 선택하거나 `main`에 새 커밋을 push합니다. 워크플로가 테스트와 빌드를 실행하고 Pages에 게시합니다.
5. **Settings → Pages**의 배포 주소를 엽니다. Firebase Authentication의 **Settings → Authorized domains**에 게시 주소의 호스트(예: `아이디.github.io`)를 등록합니다. URL 경로는 입력하지 않습니다.
6. 게시 주소에서 방을 새로 만들고, 두 스마트폰으로 QR과 코드 입장을 확인합니다. 실제 사용할 QR은 게시 주소에서 생성한 QR입니다.

[GitHub Pages 게시 방법](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Vite 정적 배포 안내](https://vite.dev/guide/static-deploy.html)

## 운영 방식

- 한 방 기본 60명, 설정 상한 80명으로 정했습니다. Firebase Spark의 연결 한도는 프로젝트 전체 동시 100연결로, 복수 방과 추가 탭도 연결을 사용합니다. 방 인원 설정이 프로젝트 사용량을 예약하지는 않습니다. Firebase 사용량 화면과 실제 리허설을 기준으로 운영하세요. [Realtime Database 한도](https://firebase.google.com/docs/database/usage/limits)
- 리허설은 가능하면 실제 모임과 같은 Wi-Fi에서 진행하세요. Firebase Authentication의 신규 계정 생성 제한은 IP 단위로 적용되므로 같은 네트워크에서 한꺼번에 새 로그인에 실패하면 모바일 데이터를 사용하거나 입장을 나눠 진행하세요. [Firebase Authentication 한도](https://firebase.google.com/docs/auth/limits)
- 진행자 브라우저가 입장과 차례 요청을 처리하고 트랜잭션으로 공통 게임 상태를 갱신합니다. 진행자 기기는 모임 내내 페이지를 열어 두고 화면 절전이나 백그라운드 전환을 피하세요. 끊기면 같은 브라우저에서 다시 열어 이어갈 수 있습니다. 브라우저 데이터를 지우거나 다른 기기로 옮기면 해당 익명 계정 및 진행자 권한을 되찾을 수 없습니다.
- 시작 후에도 잠금이 풀려 있으면 QR과 코드로 추가 입장이 가능합니다. 새 참여자는 다음 라운드에 순서가 반영됩니다. 관리 도구로 내보낸 계정은 같은 모임에 다시 입장할 수 없습니다.
- 익명 UID, 닉네임, 모임 진행정보, 준비 상태, 임시 반응만 사용합니다. 종료 후 진행자가 모임방 삭제를 실행하면 관련 RTDB 데이터를 함께 제거합니다. Firebase Authentication의 익명 계정 기록은 프로젝트 관리자가 필요에 따라 콘솔에서 관리합니다.
- 설치 가능한 PWA는 HTTPS에서 지원되며, 캐시가 준비된 뒤 개인 연습을 오프라인으로 열 수 있습니다. 실시간 모임에는 인터넷이 필요합니다.

## 프로젝트 구조

```text
faith-together/
├── .github/workflows/pages.yml    GitHub Pages 빌드 및 게시
├── .env.example                   Firebase 웹 환경변수 예제
├── database.rules.json            Realtime Database 접근 규칙
├── firebase.json                  Rules 경로 및 에뮬레이터 설정
├── public/                        앱 아이콘
├── scripts/                       앱 아이콘 생성 스크립트
├── src/
│   ├── App.tsx                    홈, 입장, 질문 미리보기, 개인 연습
│   ├── RoomView.tsx               대기실, 실시간 차례, 반응, 마무리
│   ├── Admin.tsx                  진행자 도구와 질문 관리
│   ├── firebase.ts                인증, 구독, 요청, 트랜잭션
│   ├── game.ts                    차례, 카드, 질문 변경 로직
│   ├── questions.json             기본 120문항 및 모두의 질문 5문항
│   └── style.css                  반응형 레이아웃 및 라이트·다크 테마
├── tests/                         게임 로직, Firebase 규칙, 브라우저 통합 테스트
├── GUIDE.md                       진행자·참여자 사용 설명서
└── TEST-REPORT.md                 검증 결과와 운영 전 확인 항목
```

## 테스트 명령

```sh
npm test
npm run build
npm run test:rules
```

개발 Firebase 에뮬레이터 연결을 브라우저에서 확인하려면 두 터미널을 사용합니다.

```sh
npx firebase emulators:start --project demo-faith-together --only auth,database
```

다른 터미널에서 `VITE_USE_EMULATORS=true`를 설정하고 `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`를 실행합니다. PowerShell은 `$env:VITE_USE_EMULATORS='true'`를 사용합니다. 브라우저 통합 테스트는 `BROWSER_EXECUTABLE`에 로컬 Chrome 또는 Edge의 실행 파일 경로를 넣은 뒤 `node tests/browser.mjs`를 실행합니다. 같은 환경에서 `node --test --test-force-exit tests/capacity.mjs`는 정원과 동기화를 검증합니다. `npm run build` 이후 `node tests/pwa.mjs`로 하위 경로와 오프라인 개인 연습을 확인합니다.
