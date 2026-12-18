/* Firebase 설정값
   Firebase 콘솔 → 프로젝트 설정(톱니바퀴) → 일반 → 내 앱 → 웹 앱 → "SDK 설정 및 구성"에 나오는 값을
   아래 따옴표 안에 그대로 붙여넣으세요. (이 값들은 공개되어도 괜찮은 값입니다. 보안은 firestore.rules 가 맡습니다.)
   설정 방법 전체: 저장소의 MEMBERS_SETUP.md
 */
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: ""
};

/* Firebase 인증 → 로그인 방법 → OpenID Connect 로 카카오를 추가할 때 정한 제공업체 ID */
export const KAKAO_PROVIDER_ID = "oidc.kakao";
