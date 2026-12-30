# 우리 48기 · 웹

무역보험공사 48기 동기들을 위한 모바일 웹입니다. HTML, CSS, JavaScript로 구성해 GitHub Pages에서 별도 빌드 없이 실행됩니다.

- 전달받은 합숙연수 단체사진을 원본 비율로 보여주는 첫 화면과 동기들 탭
- 이번 달·다음 달 생일자를 나란한 두 박스에 날짜순으로 세로 표시
- CSV와 추가 전달 정보 기준 30명 명단, 이름·MBTI 검색과 정렬
- I/E/무관 등 네 개 연속 다이얼, 터치·마우스·스크롤·키보드 조작
- 16개 MBTI 유형별 다섯 문장 특징과 MBTIonline 참고 링크
- 아이폰 홈 화면에 추가할 때 사용하는 K-SURE 48기 아이콘

사용자가 제공한 기수 정보 CSV와 추가 전달 내용을 반영했습니다. 임현호·노건휘·김민현·장희우로 이름을 수정하고, 박지민(2월 11일, INFP), 이지은(12월 6일, INTJ), 이승은(12월 12일, ESTJ)을 추가했습니다. 생일 30명, MBTI 29명이며 권예나의 MBTI는 미등록입니다. 30명이 모두 등록되어 합류 예정 자리는 표시하지 않습니다.

## 로컬 실행

이 폴더에서 `python3 -m http.server 4173`을 실행하고 `http://localhost:4173`을 엽니다. `file://`로 직접 열면 브라우저의 모듈·데이터 읽기 제한이 적용될 수 있습니다. 검사 명령은 `npm test`이며 설치할 패키지는 없습니다.

## GitHub Pages

저장소: [oopspark/web_temp](https://github.com/oopspark/web_temp)

사이트 주소: [우리 48기](https://oopspark.github.io/web_temp/)

이 폴더의 내용이 저장소 루트에 오도록 업로드하고, 저장소 Settings → Pages → Deploy from a branch → main / (root)를 선택합니다. `.nojekyll` 파일을 포함합니다. 모든 자산과 데이터 경로는 상대 경로이므로 프로젝트 사이트의 하위 경로에서도 동작합니다.

## 데이터 수정

`data/cohort.json`에서 이름·생일·MBTI와 유형별 설명을 수정합니다. 실제 MBTI를 입력하면 해당 멤버의 `isMBTIExample`을 `false`로 바꿉니다. 단체사진을 `assets/`에 넣고 `groupPhoto` 값을 해당 상대 경로(예: `assets/group-photo.jpg`)로 설정하면 첫 화면에 표시됩니다. 수정 사항을 main 브랜치에 커밋하면 다시 배포됩니다.

아이폰에서는 Safari의 공유 → 홈 화면에 추가를 사용하면 앱 아이콘으로 실행할 수 있습니다.

유형 설명 참고: [The Myers-Briggs Company · MBTIonline](https://www.mbtionline.com/mbti-types)
