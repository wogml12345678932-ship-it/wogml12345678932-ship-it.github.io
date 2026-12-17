/* 방문자 수·버튼 클릭 기록 (구글 애널리틱스 GA4)
   - 결과는 analytics.google.com 에서 사장님 구글 계정으로만 볼 수 있습니다.
   - GA_ID 에 측정 ID(G-로 시작)를 넣으면 기록이 시작됩니다. 비어 있으면 아무것도 하지 않습니다.
   - 내 방문 제외: 내 휴대폰·컴퓨터에서 btrun.co.kr/?me=1 을 한 번 열면 그 기기(브라우저)의 방문은 기록하지 않습니다.
     (다시 기록하려면 btrun.co.kr/?me=0)
   - 자동 프로그램(사이트 점검·작업용 브라우저 등)의 방문도 기록하지 않습니다. */
(function () {
  var GA_ID = '';

  var q = new URLSearchParams(location.search).get('me');
  function note(t) {
    var go = function () {
      var d = document.createElement('div');
      d.textContent = t;
      d.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:9999;background:#141414;color:#fff;padding:12px 18px;border-radius:10px;font-size:15px;box-shadow:0 4px 16px rgba(0,0,0,.3)';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 4000);
    };
    if (document.body) go(); else addEventListener('DOMContentLoaded', go);
  }
  try {
    if (q === '1') { localStorage.setItem('btrun_me', '1'); note('이 기기의 방문은 이제 기록하지 않습니다.'); }
    if (q === '0') { localStorage.removeItem('btrun_me'); note('이 기기의 방문을 다시 기록합니다.'); }
    if (localStorage.getItem('btrun_me')) return;
  } catch (e) {}
  if (navigator.webdriver || /HeadlessChrome|bot|crawl|spider|Yeti/i.test(navigator.userAgent)) return;
  if (!GA_ID) return;

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  gtag('config', GA_ID);

  /* 버튼 종류 → 이벤트 이름 (구글 애널리틱스 '이벤트' 화면에 이 이름으로 보입니다) */
  function kind(el) {
    if (el.id === 'send') return 'form_sms';            // 상담 폼: 문자로 보내기
    if (el.id === 'cp') return 'form_copy';             // 상담 폼: 내용 복사
    var h = el.getAttribute('href') || '';
    if (h.indexOf('tel:') === 0) return 'click_call';   // 전화
    if (h.indexOf('sms:') === 0) return 'click_sms';    // 문자
    if (h.indexOf('#contact') > -1) return 'click_consult'; // 상담 신청·상담하기
    if (h.indexOf('naver.me') > -1) return 'click_naver_place';
    if (h.indexOf('instagram.com') > -1) return 'click_instagram';
    if (h.indexOf('youtube.com') > -1) return 'click_youtube';
    if (/^\/(speed|elite|kids)\/$/.test(h)) return 'click_program_page';
    return 'click_other';
  }
  function where(el) {
    if (el.closest('.mbar')) return '하단 고정바';
    if (el.closest('body > nav')) return '상단 메뉴';
    if (el.closest('header')) return '첫 화면';
    if (el.closest('footer')) return '맨 아래';
    var sec = el.closest('section[id]');
    return sec ? sec.id : '본문';
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('a, button');
    if (!el) return;
    var name = (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    gtag('event', kind(el), {
      button_name: name + (el.dataset.p ? ' (' + el.dataset.p + ')' : ''),
      button_place: where(el)
    });
  }, true);
})();
