/* 뷰티풀런 회원 전용 페이지
   - 카카오 로그인(Firebase 인증의 OpenID Connect 제공업체) → 가입 신청 → 관리자 승인 → 회원 전용 글 열람
   - 데이터는 Firebase Firestore 에 저장되고, 누가 무엇을 볼 수 있는지는 firestore.rules 가 정합니다.
 */
import { firebaseConfig, KAKAO_PROVIDER_ID } from './firebase-config.js';

const V = 'https://www.gstatic.com/firebasejs/13.5.1/';
const $ = id => document.getElementById(id);
const views = ['v-load', 'v-setup', 'v-login', 'v-join', 'v-wait', 'v-admin', 'v-member'];
const show = (...ids) => views.forEach(v => { $(v).hidden = !ids.includes(v); });
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  Object.assign(e, props);
  kids.forEach(k => e.append(k));
  return e;
};
const fmt = ts => ts && ts.toDate ? ts.toDate().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '';

/* 유튜브 주소 → 영상 ID */
function ytId(url) {
  try {
    const u = new URL(url);
    if (u.hostname === 'youtu.be') return u.pathname.slice(1);
    if (/(^|\.)youtube\.com$/.test(u.hostname)) {
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]+)/);
      if (m) return m[2];
    }
  } catch (e) {}
  return '';
}

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  show('v-setup');
} else {
  start().catch(e => { console.error(e); show('v-setup'); });
}

async function start() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(V + 'firebase-app.js'),
    import(V + 'firebase-auth.js'),
    import(V + 'firebase-firestore.js')
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  auth.languageCode = 'ko';
  const db = F.getFirestore(app);
  const provider = new A.OAuthProvider(KAKAO_PROVIDER_ID);
  provider.addScope('openid');
  provider.addScope('profile_nickname');

  const rememberNick = r => {
    const nick = r && A.getAdditionalUserInfo(r)?.profile?.nickname;
    if (nick) sessionStorage.setItem('btrun_nick', nick);
  };
  const loginError = e => {
    console.error(e);
    $('lerr').textContent = e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request'
      ? '로그인 창이 닫혔어요. 다시 눌러 주세요.'
      : '로그인에 실패했어요. 잠시 뒤 다시 시도하거나 010-3760-6872 로 연락 주세요.';
  };

  A.getRedirectResult(auth).then(rememberNick).catch(loginError);

  $('kakao').addEventListener('click', async () => {
    $('lerr').textContent = '';
    try {
      rememberNick(await A.signInWithPopup(auth, provider));
    } catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
        A.signInWithRedirect(auth, provider);
      } else loginError(e);
    }
  });
  $('out').addEventListener('click', () => A.signOut(auth));

  let user = null;

  A.onAuthStateChanged(auth, async u => {
    user = u;
    $('out').hidden = !u;
    if (!u) return show('v-login');
    show('v-load');
    try {
      const [adm, prof] = await Promise.all([
        F.getDoc(F.doc(db, 'admins', u.uid)),
        F.getDoc(F.doc(db, 'users', u.uid))
      ]);
      const isAdmin = adm.exists();
      const p = prof.exists() ? prof.data() : null;
      if (isAdmin) {
        show('v-admin', 'v-member');
        $('hi').textContent = '관리자로 로그인됨';
        loadPosts(true);
        loadUsers();
      } else if (!p) {
        $('jn').value = sessionStorage.getItem('btrun_nick') || '';
        show('v-join');
      } else if (p.approved) {
        $('hi').textContent = p.name + ' 님';
        show('v-member');
        loadPosts(false);
      } else {
        $('wn').textContent = p.name;
        $('wid').textContent = u.uid;
        show('v-wait');
      }
    } catch (e) {
      console.error(e);
      $('lerr').textContent = '회원 정보를 불러오지 못했어요. 새로고침해 주세요.';
      show('v-login');
    }
  });

  /* 가입 신청 */
  $('jf').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('jn').value.trim();
    const pg = document.querySelector('input[name=jp]:checked');
    if (!name || !pg || !user) return;
    $('jerr').textContent = '';
    try {
      await F.setDoc(F.doc(db, 'users', user.uid), {
        name,
        program: pg.value,
        kakaoName: (sessionStorage.getItem('btrun_nick') || '').slice(0, 60),
        approved: false,
        createdAt: F.serverTimestamp()
      });
      $('wn').textContent = name;
      $('wid').textContent = user.uid;
      show('v-wait');
    } catch (err) {
      console.error(err);
      $('jerr').textContent = '신청이 저장되지 않았어요. 다시 시도해 주세요.';
    }
  });

  /* 회원 전용 글 */
  async function loadPosts(isAdmin) {
    const list = $('posts');
    list.replaceChildren();
    try {
      const snap = await F.getDocs(F.query(F.collection(db, 'posts'), F.orderBy('createdAt', 'desc'), F.limit(50)));
      $('posts0').hidden = !snap.empty;
      snap.forEach(d => {
        const p = d.data();
        const li = el('li', { className: 'post' },
          el('h3', { textContent: p.title }),
          el('time', { textContent: fmt(p.createdAt) }),
          el('p', { className: 'txt', textContent: p.body }));
        const id = p.video && ytId(p.video);
        if (id) {
          li.append(el('iframe', {
            src: 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id),
            title: p.title, loading: 'lazy', allowFullscreen: true
          }));
        } else if (p.video && /^https:\/\//.test(p.video)) {
          li.append(el('a', { href: p.video, textContent: '영상 보기', target: '_blank', rel: 'noopener' }));
        }
        if (isAdmin) {
          const del = el('button', { type: 'button', className: 'btn b-line sm', textContent: '글 삭제' });
          del.addEventListener('click', async () => {
            if (!confirm('이 글을 삭제할까요?')) return;
            await F.deleteDoc(F.doc(db, 'posts', d.id));
            loadPosts(true);
          });
          li.append(el('div', {}, del));
        }
        list.append(li);
      });
    } catch (e) {
      console.error(e);
      $('posts0').hidden = false;
      $('posts0').textContent = '글을 불러오지 못했어요. 새로고침해 주세요.';
    }
  }

  /* 관리자: 새 글 */
  $('pf').addEventListener('submit', async e => {
    e.preventDefault();
    $('perr').textContent = '';
    try {
      await F.addDoc(F.collection(db, 'posts'), {
        title: $('pt').value.trim(),
        body: $('pb').value.trim(),
        video: $('pv').value.trim(),
        createdAt: F.serverTimestamp()
      });
      $('pf').reset();
      loadPosts(true);
    } catch (err) {
      console.error(err);
      $('perr').textContent = '글이 저장되지 않았어요. 다시 시도해 주세요.';
    }
  });

  /* 관리자: 회원 목록·승인 */
  async function loadUsers() {
    const snap = await F.getDocs(F.query(F.collection(db, 'users'), F.orderBy('createdAt', 'desc')));
    const pend = $('pend'), mem = $('mem');
    pend.replaceChildren(); mem.replaceChildren();
    let np = 0;
    const btn = (text, cls, fn) => {
      const b = el('button', { type: 'button', className: 'btn sm ' + cls, textContent: text });
      b.addEventListener('click', async () => { b.disabled = true; try { await fn(); } finally { loadUsers(); } });
      return b;
    };
    snap.forEach(d => {
      const u = d.data();
      const ref = F.doc(db, 'users', d.id);
      const info = el('div', {},
        el('b', { textContent: u.name }), ' ',
        el('span', { className: 'tag2' + (u.approved ? ' ok' : ''), textContent: u.approved ? '승인됨' : '대기' }),
        el('div', { className: 'muted', textContent: [u.program, u.kakaoName && '카카오: ' + u.kakaoName, fmt(u.createdAt)].filter(Boolean).join(' · ') }));
      if (!u.approved) {
        np++;
        pend.append(el('li', {}, info.cloneNode(true), el('div', { className: 'btns' },
          btn('승인', 'b-red', () => F.updateDoc(ref, { approved: true })),
          btn('거절', 'b-line', () => confirm(u.name + ' 님의 신청을 거절할까요?') && F.deleteDoc(ref)))));
      }
      mem.append(el('li', {}, info, u.approved
        ? btn('승인 취소', 'b-line', () => confirm(u.name + ' 님의 회원 승인을 취소할까요?') && F.updateDoc(ref, { approved: false }))
        : btn('승인', 'b-red', () => F.updateDoc(ref, { approved: true }))));
    });
    $('pc').textContent = np;
    $('pend0').hidden = np > 0;
    $('mc').textContent = snap.size;
  }
}
