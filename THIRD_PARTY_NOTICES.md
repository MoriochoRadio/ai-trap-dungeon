이 저장소의 코드는 MIT([LICENSE](LICENSE))이고, 아래 것들은 각자의 조건을 따릅니다.
The code in this repository is MIT ([LICENSE](LICENSE)); the items below follow their own terms.

## 저장소에 들어 있는 것 / Included in this repository

다른 사람의 코드, 그림, 글꼴 파일은 들어 있지 않습니다. 그림은 `src/draw.js`의 코드로 그립니다.
No third-party code, art or font files are included. The graphics are drawn by the code in `src/draw.js`.

`package.json`의 개발용 패키지(jsdom, @napi-rs/canvas)는 화면 시험에만 쓰고 저장소에 들어 있지 않습니다.
The development packages in `package.json` (jsdom, @napi-rs/canvas) are used only by the page test and are not included here.

## 파일은 들어 있지 않고 불러오기만 함 / Loaded only, no files included

페이지를 열 때 `index.html`이 Google Fonts에서 글꼴을 불러옵니다. 불러오지 못하면 기기의 글꼴로 보입니다.
When the page opens, `index.html` loads these fonts from Google Fonts. If that fails, the device's own fonts are used.

| 무엇 / What | 어디에 / Where | 라이선스 / License | 출처 / Source | 라이선스 전문 / License text |
|---|---|---|---|---|
| Do Hyeon | `index.html`, `style.css` | SIL Open Font License 1.1 | <https://fonts.google.com/specimen/Do+Hyeon> | <https://openfontlicense.org> |
| Gothic A1 | `index.html`, `style.css` | SIL Open Font License 1.1 | <https://fonts.google.com/specimen/Gothic+A1> | <https://openfontlicense.org> |
