/* Mysterious Christmas Party — 마음에 남은 사람 ---------------------------- */
(function () {
  'use strict';

  var CFG = window.PARTY || {};
  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ── 적는 칸 다듬기 ────────────────────────────────────── */
  function formatPhone(v) {
    var n = v.replace(/\D/g, '').slice(0, 11);
    if (n.length < 4) return n;
    if (n.length < 8) return n.slice(0, 3) + '-' + n.slice(3);
    return n.slice(0, 3) + '-' + n.slice(3, 7) + '-' + n.slice(7);
  }

  $$('input[type="tel"]').forEach(function (el) {
    el.addEventListener('input', function () {
      var atEnd = el.selectionStart === el.value.length;
      el.value = formatPhone(el.value);
      if (atEnd) el.setSelectionRange(el.value.length, el.value.length);
    });
  });

  $$('.input').forEach(function (el) {
    el.addEventListener('input', function () { clearError(el.name); });
  });
  $$('.choice input').forEach(function (el) {
    el.addEventListener('change', function () { clearError(el.name); });
  });

  /* ── 잘못 적은 곳 알려주기 ─────────────────────────────── */
  function setError(name, msg) {
    var box = $('[data-err-for="' + name + '"]');
    if (box) { box.textContent = msg; box.classList.add('is-on'); }
    var input = $('#' + name) || document.getElementsByName(name)[0];
    if (input && input.classList.contains('input')) input.classList.add('is-bad');
    var group = input && input.closest ? input.closest('fieldset') : null;
    if (group) { var cs = $('.choices', group); if (cs) cs.classList.add('is-bad'); }
  }

  function clearError(name) {
    if (!name) return;
    var box = $('[data-err-for="' + name + '"]');
    if (box) { box.textContent = ''; box.classList.remove('is-on'); }
    var input = $('#' + name) || document.getElementsByName(name)[0];
    if (input && input.classList && input.classList.contains('input')) input.classList.remove('is-bad');
    var group = input && input.closest ? input.closest('fieldset') : null;
    if (group) { var cs = $('.choices', group); if (cs) cs.classList.remove('is-bad'); }
  }

  function valueOf(name) {
    var nodes = document.getElementsByName(name);
    if (!nodes.length) return '';
    if (nodes[0].type === 'radio') {
      for (var i = 0; i < nodes.length; i++) if (nodes[i].checked) return nodes[i].value;
      return '';
    }
    return (nodes[0].value || '').trim();
  }

  /* 이름 비교용: 띄어쓰기와 대소문자를 무시합니다 */
  function key(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }

  var RULES = [
    ['name',   function (v) { return v.length >= 2 ? '' : '성함을 적어주세요.'; }],
    ['gender', function (v) { return v ? '' : '성별을 골라주세요.'; }],
    ['phone',  function (v) { return /^01\d-\d{3,4}-\d{4}$/.test(v) ? '' : '핸드폰 번호를 정확히 적어주세요. 예) 010-1234-5678'; }],
    ['pick1',  function (v) { return v ? '' : '첫 번째 사람의 이름을 적어주세요.'; }],
    ['pick2',  function (v) { return v ? '' : '두 번째 사람의 이름을 적어주세요.'; }],
    ['pick3',  function (v) { return v ? '' : '세 번째 사람의 이름을 적어주세요.'; }],
    ['memo',   function (v) { return v.length >= 5 ? '' : '파티 후기를 다섯 글자 이상 적어주세요.'; }]
  ];

  function check() {
    var bad = [];
    RULES.forEach(function (r) {
      var msg = r[1](valueOf(r[0]));
      if (msg) { setError(r[0], msg); bad.push(r[0]); }
      else clearError(r[0]);
    });

    // 같은 사람을 두 번 적었거나, 자기 이름을 적은 경우
    var me = key(valueOf('name'));
    var seen = {};
    ['pick1', 'pick2', 'pick3'].forEach(function (p) {
      var k = key(valueOf(p));
      if (!k || bad.indexOf(p) >= 0) return;
      if (k === me) { setError(p, '본인이 아닌 다른 분의 이름을 적어주세요.'); bad.push(p); }
      else if (seen[k]) { setError(p, '앞에서 이미 적은 이름이에요. 다른 분을 적어주세요.'); bad.push(p); }
      seen[k] = true;
    });

    return bad[0] || null;
  }

  /* ── 보내기 ────────────────────────────────────────────── */
  var form = $('#form');
  var send = $('#send');
  var label = $('.send__label');
  var formerr = $('#formerr');

  function say(msg) {
    if (!formerr) return;
    formerr.textContent = msg || '';
    formerr.hidden = !msg;
  }

  function payload() {
    return {
      kind:   'pick',
      name:   valueOf('name'),
      gender: valueOf('gender'),
      phone:  valueOf('phone'),
      pick1:  valueOf('pick1'),
      pick2:  valueOf('pick2'),
      pick3:  valueOf('pick3'),
      memo:   valueOf('memo'),
      sentAt: new Date().toISOString()
    };
  }

  function finish() {
    var tail = $('#doneTail');
    if (tail) tail.textContent = valueOf('phone') + '로';
    $$('.invite, .note, .apply').forEach(function (el) { el.hidden = true; });
    var done = $('#done');
    if (done) {
      done.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      done.setAttribute('tabindex', '-1');
      done.focus({ preventScroll: true });
    }
  }

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      say('');

      var bad = check();
      if (bad) {
        say('아직 확인이 필요한 칸이 있어요. 표시된 곳을 고쳐주세요.');
        var el = $('#' + bad) || document.getElementsByName(bad)[0];
        if (el) {
          (el.closest('.field, .pick') || el).scrollIntoView({ block: 'center', behavior: 'smooth' });
          if (el.focus) setTimeout(function () { el.focus({ preventScroll: true }); }, 320);
        }
        return;
      }

      if (!CFG.endpoint || /__APPS_SCRIPT_URL__/.test(CFG.endpoint)) {
        say('응답을 받을 주소가 아직 연결되지 않았어요. 운영진에게 알려주세요.');
        return;
      }

      send.disabled = true;
      label.textContent = '보내는 중…';

      try {
        var res = await fetch(CFG.endpoint, {
          method: 'POST',
          body: JSON.stringify(payload())    // text/plain 단순 요청이라 preflight 없이 나갑니다
        });
        var out = null;
        try { out = await res.json(); } catch (err) {}
        if (res.ok && out && out.ok) { finish(); return; }
        throw new Error((out && out.error) || ('HTTP ' + res.status));
      } catch (err) {
        send.disabled = false;
        label.textContent = '다시 보내기';
        say('보내지 못했어요. 인터넷 연결을 확인하고 한 번 더 눌러주세요. 계속 안 되면 인스타그램 @' +
            (CFG.instagram || 'zzinchinso.official') + ' 으로 DM 주세요.');
      }
    });
  }
})();
