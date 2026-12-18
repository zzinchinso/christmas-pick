# Mysterious Christmas Party — 마음에 남은 사람

파티가 끝난 뒤 참가자가 마음에 드는 이성 세 명을 적어 보내는 페이지입니다.
신청 페이지와 같은 엽서 디자인을 씁니다.

- 페이지: https://zzinchinso.github.io/christmas-pick/
- 응답 시트: https://docs.google.com/spreadsheets/d/1IgdaKfjdDt742fK5MW2DRxBtLXelPh-5D-dknyOKhs4/edit
- Apps Script: 「크리스마스 파티 호감 투표 받는 곳」 (zzinchinso.official 계정)

## 응답이 가는 길

```
홈페이지 ──POST(JSON)──▶ Apps Script 웹 앱 ──▶ '크리스마스 파티 호감 투표' 스프레드시트
                                              ├ 응답: 한 사람당 한 줄
                                              └ 매칭: 서로가 서로를 적은 두 사람 (응답마다 새로 그림)
```

같은 이름으로 두 번 보내면 매칭은 마지막 응답으로 셉니다. 이름은 띄어쓰기와
대소문자를 무시하고 비교합니다.

## 백엔드 연결하기

1. https://script.google.com 에서 새 프로젝트를 만들고 `apps-script/Code.gs` 를 붙여넣기
2. 함수 목록에서 `setup` 을 골라 실행하고 권한 허용 → 내 드라이브에 스프레드시트가 생깁니다
3. 배포 → 새 배포 → 유형 '웹 앱' (실행 계정: 나, 액세스 권한: 모든 사용자)
4. 만들어진 `.../exec` 주소를 `index.html` 의 `window.PARTY.endpoint` 에 넣고 커밋

코드를 고친 뒤에는 **배포 관리 → 수정 → 새 버전**으로 올려야 반영됩니다.
