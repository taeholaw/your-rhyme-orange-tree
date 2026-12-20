# 너의 라임 오렌지 나무

한국어 라임 생성기. 단어나 구절을 넣으면 실제 발음으로 바꿔, 끝에서부터 모음이 맞는 한국어 단어와 두 단어 구절을 점수순으로 찾아 주는 라임 사전입니다.

Made by 이태호 변호사 aka ENESTY

## 기능
- 초성·중성·종성 분해와 발음 변환(연음, 겹받침, ㅎ 축약·탈락, 구개음화, 비음화, 유음화, 경음화)
- 끝에서부터 모음이 이어서 맞는 음절 수로 순위, 받침·초성이 비슷하면 가산점
- 모음 패턴 검색(예: `ㅏㅏㅣ`), 받침까지 맞추기, 두 단어 구절 조합, 가사 메모

서버 없이 브라우저에서만 동작하는 정적 사이트입니다. 파일: `index.html`, `rhyme.js`(라임 엔진), `app.js`(화면), `words.json`(단어 목록).

## GitHub Pages로 올리기
1. GitHub에서 새 저장소를 만들고(Public) 이 폴더의 파일을 모두 올립니다(`.nojekyll` 포함).
2. 저장소 Settings → Pages → Build and deployment에서 Source를 "Deploy from a branch", Branch를 `main` / `/(root)`로 저장합니다.
3. 몇 분 뒤 `https://<계정명>.github.io/<저장소명>/` 주소로 열립니다.

## 출처와 라이선스
- 단어 목록 `words.json`: [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords)의 한국어 상위 5만 단어(OpenSubtitles 2018 기반)에서 한글로만 된 49,302개를 뽑은 것입니다. 원 자료의 라이선스는 CC BY-SA 4.0이며, 이 파일도 같은 조건(저작자 표시, 동일조건 변경허락)으로 배포됩니다. 자세한 내용은 `NOTICE.md`를 보세요.
- 발음 규칙은 [g2pK](https://github.com/Kyubyong/g2pK)(Apache 2.0)를 참고해 직접 단순화해 구현했습니다. g2pK의 코드는 들어 있지 않습니다.
- 코드(`index.html`, `rhyme.js`, `app.js`)의 라이선스는 저장소 주인이 정합니다. `NOTICE.md` 참고.
