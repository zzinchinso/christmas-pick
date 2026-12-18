/**
 * Mysterious Christmas Party — 마음에 남은 사람 받는 곳
 *
 * 하는 일
 *   1. 홈페이지가 보낸 응답을 '응답' 시트에 한 줄 덧붙입니다.
 *   2. 응답이 들어올 때마다 '매칭' 시트를 새로 그립니다.
 *      서로가 서로를 적은 두 사람만 한 줄씩 나옵니다.
 *
 * 처음 한 번
 *   1. 위쪽 함수 목록에서 setup 을 고르고 ▶ 실행 → 권한 허용
 *      (내 드라이브에 '크리스마스 파티 호감 투표' 스프레드시트가 생깁니다.
 *       실행 로그에 주소가 찍힙니다.)
 *   2. 배포 → 새 배포 → 유형 '웹 앱'
 *      실행 계정: 나,  액세스 권한: 모든 사용자
 *   3. 만들어진 /exec 주소를 index.html 의 endpoint 에 넣습니다.
 *   코드를 고친 뒤에는 '배포 관리 → 수정 → 새 버전'으로 올려야 반영됩니다.
 */

var BOOK_TITLE  = '크리스마스 파티 호감 투표';
var ANSWERS     = '응답';
var MATCHES     = '매칭';

var COLUMNS = ['타임스탬프', '성함', '성별', '핸드폰 번호', '1순위', '2순위', '3순위', '파티 후기'];
var MATCH_COLUMNS = ['', '성함', '성별', '핸드폰 번호', '상대를 적은 순위', '', '성함', '성별', '핸드폰 번호', '상대를 적은 순위'];

/* ── 처음 한 번 ───────────────────────────────────────────── */
function setup() {
  var book = book_();
  Logger.log('스프레드시트: ' + book.getUrl());
}

/* ── 홈페이지에서 들어오는 곳 ─────────────────────────────── */
function doGet() {
  return json_({ ok: true, service: '크리스마스 파티 호감 투표' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(25000); } catch (err) { return json_({ ok: false, error: 'busy' }); }

  try {
    if (!e || !e.postData || !e.postData.contents) return json_({ ok: false, error: 'empty body' });
    var d = JSON.parse(e.postData.contents);

    var row = [
      Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy. M. d a h:mm:ss'),
      trim_(d.name, 20),
      trim_(d.gender, 4),
      trim_(d.phone, 20),
      trim_(d.pick1, 40),
      trim_(d.pick2, 40),
      trim_(d.pick3, 40),
      trim_(d.memo, 1000)
    ];
    if (!row[1] || !row[3] || !row[4] || !row[5] || !row[6] || !row[7]) {
      return json_({ ok: false, error: 'name, phone, three picks and review are required' });
    }

    // 시트가 수식으로 읽지 않도록 = + - @ 로 시작하는 값 앞에 ' 를 붙입니다
    row = row.map(function (v, i) { return i > 0 && /^[=+\-@]/.test(v) ? "'" + v : v; });

    var sheet = answers_();
    sheet.appendRow(row);
    sheet.getRange(sheet.getLastRow(), 4).setNumberFormat('@').setValue(row[3]);

    try { 매칭_다시_그리기(); } catch (err) { /* 매칭이 실패해도 응답은 저장됐습니다 */ }

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

/* ── 매칭 ─────────────────────────────────────────────────
   같은 이름으로 두 번 보냈다면 마지막 응답만 셉니다.
   이름은 띄어쓰기와 대소문자를 무시하고 비교합니다.          */
function 매칭_다시_그리기() {
  var values = answers_().getDataRange().getValues().slice(1);

  var people = {};          // key -> 마지막 응답
  values.forEach(function (r) {
    var k = key_(r[1]);
    if (k) people[k] = { name: r[1], gender: r[2], phone: r[3], picks: [key_(r[4]), key_(r[5]), key_(r[6])] };
  });

  var keys = Object.keys(people);
  var out = [];
  for (var i = 0; i < keys.length; i++) {
    for (var j = i + 1; j < keys.length; j++) {
      var a = people[keys[i]], b = people[keys[j]];
      var ab = a.picks.indexOf(keys[j]);
      var ba = b.picks.indexOf(keys[i]);
      if (ab >= 0 && ba >= 0) {
        out.push([out.length + 1, a.name, a.gender, a.phone, (ab + 1) + '순위', '♥',
                  b.name, b.gender, b.phone, (ba + 1) + '순위']);
      }
    }
  }
  // 둘 다 1순위로 적은 짝이 위로 오도록
  out.sort(function (x, y) { return (parseInt(x[4]) + parseInt(x[9])) - (parseInt(y[4]) + parseInt(y[9])); });
  out.forEach(function (r, i) { r[0] = i + 1; });

  var sheet = sheet_(MATCHES, MATCH_COLUMNS);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, MATCH_COLUMNS.length).clearContent();
  if (out.length) {
    sheet.getRange(2, 1, out.length, MATCH_COLUMNS.length).setNumberFormat('@').setValues(out);
  }
  return out.length;
}

/* ── 돕는 함수들 ──────────────────────────────────────────── */
function book_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('BOOK_ID');
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (e) { /* 지워졌으면 새로 만듭니다 */ }
  }
  var book = SpreadsheetApp.create(BOOK_TITLE);
  props.setProperty('BOOK_ID', book.getId());

  var first = book.getSheets()[0];
  first.setName(ANSWERS);
  header_(first, COLUMNS);
  first.getRange('D:D').setNumberFormat('@');
  first.setColumnWidth(1, 170);
  first.setColumnWidth(8, 320);

  var m = book.insertSheet(MATCHES);
  header_(m, MATCH_COLUMNS);
  m.setColumnWidth(1, 40);
  m.setColumnWidth(6, 30);
  return book;
}

function answers_() { return sheet_(ANSWERS, COLUMNS); }

function sheet_(name, head) {
  var book = book_();
  var s = book.getSheetByName(name) || book.insertSheet(name);
  if (s.getLastRow() === 0) header_(s, head);
  return s;
}

function header_(sheet, head) {
  sheet.getRange(1, 1, 1, head.length)
       .setValues([head])
       .setFontWeight('bold')
       .setBackground('#2B2150')
       .setFontColor('#F3EADE');
  sheet.setFrozenRows(1);
}

function key_(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }

function trim_(v, max) {
  var s = (v === null || v === undefined) ? '' : String(v).trim();
  return s.slice(0, max || 500);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* 편집기에서 눌러 동작을 확인할 때 씁니다. 확인 후 '응답' 시트에서 두 줄을 지워주세요. */
function 테스트로_두줄_넣어보기() {
  [
    { name: '테스트남', gender: '남자', phone: '010-0000-0001', pick1: '테스트여', pick2: '가', pick3: '나', memo: '테스트 후기' },
    { name: '테스트여', gender: '여자', phone: '010-0000-0002', pick1: '다', pick2: '테스트 남', pick3: '라', memo: '테스트 후기' }
  ].forEach(function (d) {
    Logger.log(doPost({ postData: { contents: JSON.stringify(d) } }).getContent());
  });
}
