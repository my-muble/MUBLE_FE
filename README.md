# 🎧 MUBLE · Frontend

> 좋아하는 음악에 별점을 남기고, 그 음악과 함께한 순간을 기록하는 개인 음악 아카이브

**Discover music · Keep the moment · Revisit your archive**

[주요 기능](#-what-you-can-do) · [화면 구성](#-screens) · [기술 스택](#-tech-stack) · [프로젝트 구조](#-project-structure) · [시작하기](#-getting-started) · [환경 변수](#-environment-variables) · [API 연동](#-api-integration) · [개발 가이드](#-development-guide)

---

## ✨ What You Can Do

| 영역       | 기능                                               |
| ---------- | -------------------------------------------------- |
| 홈         | 인기 앨범 랭킹과 공개 감상 기록 확인               |
| 검색       | 곡·앨범·아티스트 검색, 미리보기, 최근 검색어 관리  |
| 기록       | 음악에 별점과 감상 내용을 남기고 기록 관리         |
| 아카이브   | 연도·날짜·앨범·곡별로 감상 기록 돌아보기           |
| 마이페이지 | 프로필과 MUSE ID 확인, 닉네임 수정, 기록 통계 조회 |
| 로그인     | Google 및 Kakao 소셜 로그인                        |

## 📱 Screens

| 화면          | 주요 내용                                                |
| ------------- | -------------------------------------------------------- |
| 온보딩·로그인 | 소셜 로그인, 닉네임 설정 및 가입 완료                    |
| 홈            | 앨범 랭킹, 타인의 공개 기록                              |
| 검색          | 통합 검색, 곡·앨범·아티스트별 결과, 미리보기와 최근 검색 |
| 기록          | 감상 기록 작성·수정·삭제, 음악별 기록 목록과 상세        |
| 아카이브      | 연도별 타임라인, 날짜별 앨범, 앨범·곡별 기록             |
| 마이페이지    | 프로필, MUSE ID, 전체·월별 통계, 닉네임 및 계정 설정     |

## 🛠 Tech Stack

- **App:** React Native, Expo SDK 57, TypeScript
- **Navigation:** Expo Router
- **Authentication:** Google Sign-In, Kakao SDK
- **Quality:** ESLint, Prettier, TypeScript
- **Automation:** GitHub Actions, CodeRabbit

## 👥 Frontend Team

<div align="center">
  <img src="./docs/team/frontend-team.png" width="100%" alt="MUBLE 프론트엔드 팀 소개">
</div>

## 🗂 Project Structure

```text
src/
├── app/                 # Expo Router 화면 및 라우트 레이아웃
├── features/
│   ├── auth/            # 소셜 로그인과 토큰 저장
│   ├── home/            # 홈 화면 및 랭킹·공개 기록 API
│   ├── search/          # 검색 화면·요청·최근 검색
│   ├── music/           # 곡·앨범 상세와 감상 기록 API
│   ├── archive/         # 타임라인·앨범·곡 아카이브
│   ├── record/          # 기록 작성 및 상세 화면
│   └── my/              # 마이페이지·닉네임·통계 API
├── constants/           # 환경 변수 등 앱 공통 설정
└── styles/              # 공통 스타일
assets/                  # 앱 아이콘·이미지·폰트
```

`src/app`은 URL과 화면 진입점을 관리하고, 화면 기능과 API 처리는 각 도메인의 `src/features`에 둡니다.

## 🚀 Getting Started

### Requirements

- Node.js 22
- iOS 시뮬레이터 실행 시 macOS와 Xcode
- Android 실행 시 Android Studio와 Android SDK
- Minimum deployment: iOS 18.0, Android API 29

### Install and run

```bash
git clone https://github.com/my-muble/MUBLE_FE.git
cd MUBLE_FE
npm install
cp .env.example .env
```

`.env`에 개발 환경 값을 입력한 뒤 실행합니다.

```bash
npm start
npm run ios
npm run android
```

Google·Kakao SDK처럼 네이티브 모듈을 사용하는 로그인은 Expo Go가 아니라 네이티브 개발 빌드에서 확인해야 합니다. `npm run ios`와 `npm run android`는 각각 프로젝트의 iOS·Android 앱을 실행합니다.

## 🔐 Environment Variables

`.env.example`을 `.env`로 복사한 뒤 각 공급자 콘솔에서 발급받은 값을 입력합니다. `.env`는 Git에 올리지 마세요.

| 변수                                   | 용도 및 설정 방법                                                                                                                                                                                              |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_BASE_URL`             | 백엔드 서버의 HTTPS 기본 주소. 예: `https://api.example.com`처럼 호스트까지만 입력하고 API 경로는 붙이지 않습니다.                                                                                             |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`     | Google Cloud Console의 iOS OAuth 클라이언트 ID. 앱의 iOS Bundle ID와 일치하도록 등록합니다.                                                                                                                    |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Android 앱의 패키지명과 서명 인증서 SHA-1으로 Google Cloud Console에서 생성하는 Android OAuth 클라이언트 ID입니다. 현재 로그인 코드에서는 이 변수를 직접 읽지 않으며, Android OAuth 앱 등록 정보로 보관합니다. |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`     | Google Cloud Console의 Web application OAuth 클라이언트 ID. 현재 Google Sign-In 설정의 `webClientId`로 사용합니다.                                                                                             |
| `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`    | iOS Google 로그인 리디렉션용 URL scheme. iOS OAuth 클라이언트 ID의 역방향 scheme 형식을 사용하며 `app.config.ts`에서 검증합니다.                                                                               |
| `EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY`     | Kakao Developers의 네이티브 앱 키. Android 패키지명·키 해시와 iOS Bundle ID를 해당 키의 플랫폼 설정에 등록합니다.                                                                                              |
| `EXPO_PUBLIC_KAKAO_REST_API_KEY`       | Kakao Developers의 REST API 키. 현재 앱 내 네이티브 Kakao 로그인 경로에서는 직접 사용하지 않습니다.                                                                                                            |

Google 값은 **Google Cloud Console → Google Auth Platform → Clients**에서 앱 플랫폼별 OAuth 클라이언트를 등록해 확인합니다. Kakao 값은 **Kakao Developers → 앱 → 앱 설정 → 플랫폼 키**에서 확인합니다. Android의 패키지명과 SHA-1, iOS Bundle ID는 현재 앱 설정과 빌드 서명 정보에 맞춰 등록해야 합니다.

`EXPO_PUBLIC_` 변수는 앱 번들에 포함되는 공개 설정입니다. OAuth client secret, Kakao client secret, 비밀번호, 서버 비밀 키는 여기에 넣지 마세요.

## 🔌 API Integration

앱은 `EXPO_PUBLIC_API_BASE_URL`을 기준으로 백엔드 REST API를 호출합니다. 인증이 필요한 요청에는 저장된 Bearer access token을 보내고, 응답 형식과 필수 필드를 화면 모델로 변환합니다. 소셜 로그인은 Google ID token 또는 Kakao access token을 백엔드에 전달한 뒤 앱 토큰을 안전 저장소에 보관합니다.

| 기능            | 주요 API                                                                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 로그인          | `POST /api/auth/login/google`, `POST /api/auth/login/kakao`                                                                                                       |
| 홈              | `GET /api/home/rankings`, `GET /api/home/public-records`                                                                                                          |
| 검색            | `GET /api/search`, `/api/search/preview`, `/api/search/tracks`, `/api/search/albums`, `/api/search/artists`; 최근 검색어 조회·저장·삭제는 `/api/search/histories` |
| 곡·앨범 및 기록 | `GET /api/albums/{id}`, `GET /api/tracks/{id}`, `POST /api/music/resolve`, `GET /api/music/{id}/records/{me                                                       | others}`, `GET/POST/PATCH/DELETE /api/records` |
| 아카이브        | `/api/archive/albums`, `/api/archive/timeline`, `/api/archive/timeline/{date}`, `/api/archive/albums/{key}` 및 하위 기록·곡 조회                                  |
| 마이페이지      | `GET /api/users/me`, `PATCH /api/users/me/nickname`, `GET /api/users/me/record-stats`, `POST /api/auth/logout`                                                    |

API 요청과 응답 매핑은 각 기능의 `src/features/<feature>/api`에서 확인할 수 있습니다.

## 🧭 Development Guide

### Branch and commit

작업 브랜치는 최신 `dev`에서 생성합니다.

```text
main
└── dev
    └── 작업 브랜치 (예: feat/login, fix/search-error)
```

커밋 제목은 아래 형식을 사용합니다.

```text
[TYPE] 작업 내용
```

주요 타입: `FEAT` · `UI` · `FIX` · `REFACTOR` · `CHORE` · `DOCS`

### Issue and pull request

- 하나의 PR에는 하나의 목적을 담습니다.
- PR 설명에서 연결할 GitHub 이슈를 지정합니다. 예: `Closes #91`.
- UI 변경이 있으면 변경 화면의 캡처 또는 영상을 첨부합니다.

### Code checks

PR을 만들기 전에 아래 항목을 확인합니다.

```bash
npm run format:check
npm run lint
npm run typecheck
```

GitHub Actions도 PR에서 포맷, 린트, 타입 검사를 실행합니다.

---

<div align="center"><em>Dear Music, Love MUBLE.</em> ♡</div>
