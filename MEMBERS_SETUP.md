# 회원 전용 페이지 설정 방법 (카카오 로그인 + Firebase)

주소: https://btrun.co.kr/members/

## 어떻게 동작하나요

1. 회원이 **카카오 로그인** → 수강생 이름·프로그램을 적어 **가입 신청**
2. 원장님(관리자)이 같은 페이지에서 **승인** 버튼을 누름
3. 승인된 회원만 **회원 공지·훈련 자료**(글, 유튜브 영상)를 볼 수 있음
4. 관리자는 같은 페이지에서 글을 쓰고 지울 수 있음

아래 설정을 마치기 전까지 페이지에는 "회원 페이지 준비 중입니다"만 보입니다.

> 비용: 카카오 로그인을 Firebase에 붙이려면 Firebase를 **Blaze(종량제) 요금제**로 바꾸고 결제 카드를 등록해야 합니다.
> 월 활성 사용자 5만 명까지는 로그인 비용이 무료이고, 이 정도 규모의 학원 회원 페이지는 보통 요금이 나오지 않습니다.
> 걱정되시면 Google Cloud 결제 메뉴에서 **예산 알림**(예: 1,000원)을 걸어 두세요.

---

## 1단계. Firebase 프로젝트 만들기

1. https://console.firebase.google.com 에서 구글 계정으로 로그인 → **프로젝트 추가** (이름 예: `btrun`)
2. 왼쪽 아래 **업그레이드** → **Blaze** 요금제 선택, 결제 카드 등록
3. 프로젝트 개요 옆 톱니바퀴 → **프로젝트 설정** → 아래 **내 앱**에서 `</>`(웹) 아이콘 → 앱 이름 입력 → 등록
4. 화면에 나오는 `firebaseConfig = { apiKey: ..., authDomain: ..., ... }` 값을 복사해 둡니다
   (이 값은 공개되어도 되는 값입니다)

## 2단계. Firestore 데이터베이스 만들기

1. 왼쪽 메뉴 **빌드 → Firestore Database → 데이터베이스 만들기**
2. 위치: `asia-northeast3 (서울)` 선택, **프로덕션 모드**로 시작
3. **규칙** 탭을 열고, 이 저장소의 `firestore.rules` 파일 내용을 전부 붙여넣고 **게시**

## 3단계. 카카오 개발자 앱 만들기

1. https://developers.kakao.com → 로그인 → **내 애플리케이션 → 애플리케이션 추가하기** (앱 이름: 뷰티풀런)
2. **앱 설정 → 플랫폼 → Web 플랫폼 등록**: 사이트 도메인에 `https://btrun.co.kr` 추가
3. **제품 설정 → 카카오 로그인**
   - 활성화 설정: **ON**
   - **OpenID Connect 활성화: ON**
   - **Redirect URI**: `https://<프로젝트ID>.firebaseapp.com/__/auth/handler`
     (`<프로젝트ID>`는 1단계 firebaseConfig 의 `projectId` 값)
4. **제품 설정 → 카카오 로그인 → 동의항목**: **닉네임**을 "필수 동의"로 설정
5. **제품 설정 → 카카오 로그인 → 보안**: Client Secret **코드 생성**, 활성화 상태 **사용함**
6. 메모해 둘 값
   - **앱 키 → REST API 키** (클라이언트 ID로 사용)
   - 방금 만든 **Client Secret 코드**

## 4단계. Firebase에 카카오 로그인 연결

1. Firebase 콘솔 **빌드 → Authentication → 시작하기**
2. (처음 한 번) **설정 → Identity Platform으로 업그레이드** 를 진행
3. **로그인 방법 → 새 제공업체 추가 → OpenID Connect**
   - 이름: `kakao` → 제공업체 ID가 `oidc.kakao` 로 만들어집니다
   - 승인 유형: **코드 흐름(Code flow)**
   - 클라이언트 ID: 카카오 **REST API 키**
   - 발급자(URL): `https://kauth.kakao.com`
   - 클라이언트 보안 비밀번호: 카카오 **Client Secret**
   - 저장
   - 저장 화면에 나오는 **콜백 URL**(`https://<프로젝트ID>.firebaseapp.com/__/auth/handler`)을 3단계 카카오 Redirect URI에 똑같이 넣었는지 확인
4. **Authentication → 설정 → 승인된 도메인**에 `btrun.co.kr` 추가

## 5단계. 홈페이지에 설정값 넣기

`members/firebase-config.js` 파일을 열어 1단계에서 복사한 값을 따옴표 안에 넣습니다.

```js
export const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "btrun-xxxx.firebaseapp.com",
  projectId: "btrun-xxxx",
  storageBucket: "btrun-xxxx.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcd..."
};
```

저장하고 GitHub에 올리면 1~2분 뒤 https://btrun.co.kr/members/ 에 카카오 로그인 버튼이 나옵니다.
(값을 저에게 알려 주시면 제가 넣어 드릴 수도 있습니다.)

## 6단계. 원장님을 관리자로 등록

1. https://btrun.co.kr/members/ 에서 원장님 카카오 계정으로 로그인 → 이름 적고 가입 신청
2. "승인 대기 중" 화면 아래 **회원 번호 (관리자 등록용)** 를 눌러 나오는 긴 글자를 복사
3. Firebase 콘솔 **Firestore Database → 데이터 → 컬렉션 시작**
   - 컬렉션 ID: `admins`
   - 문서 ID: 복사한 회원 번호 붙여넣기
   - 필드: `name` (문자열) = `원재희` → 저장
4. 회원 페이지를 새로고침하면 **가입 승인 / 새 글 쓰기 / 전체 회원** 관리 화면이 보입니다

코치님 등 다른 관리자도 같은 방법으로 `admins` 에 추가하면 됩니다.

---

## 자주 생기는 문제

- **카카오톡에서 링크를 열었더니 로그인이 안 돼요** → 카카오톡 인앱 브라우저는 팝업 로그인을 막는 경우가 있습니다. 오른쪽 위 `⋮` → *다른 브라우저로 열기*. (페이지에도 안내 문구가 있습니다.)
- **"로그인에 실패했어요"** → 카카오 Redirect URI, Firebase 승인된 도메인(`btrun.co.kr`), OIDC 제공업체 ID(`oidc.kakao`)를 다시 확인하세요.
- **카카오 화면에 오류 코드가 나와요**
  - `KOE006`: 카카오 Redirect URI가 Firebase 콜백 URL과 다릅니다. 한 글자도 틀리지 않게 다시 붙여넣으세요.
  - `KOE205`: 동의항목에서 **닉네임**이 설정되지 않았습니다.
  - `KOE010` / `KOE101`: Client Secret 또는 REST API 키가 틀렸거나, Client Secret 활성화 상태가 "사용 안 함"입니다.
- **Firebase 오류 `auth/unauthorized-domain`** → Authentication → 설정 → 승인된 도메인에 `btrun.co.kr` 추가
- **Firebase 오류 `auth/operation-not-allowed`** → OpenID Connect 제공업체가 "사용 설정"되지 않았거나 ID가 `oidc.kakao`가 아닙니다.
- **승인했는데 글이 안 보여요** → 회원이 페이지를 새로고침하면 보입니다.
- **회원 탈퇴 요청** → 관리 화면 *전체 회원*에서 "승인 취소" 후, Firestore `users` 에서 해당 문서를 삭제하고 Authentication → 사용자 목록에서도 삭제하세요.
