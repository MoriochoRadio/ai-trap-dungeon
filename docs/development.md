# 개발 안내

게임만 할 때는 필요 없습니다.

## 내 컴퓨터에서 열기

`index.html`을 두 번 눌러 열거나, `npm start` 뒤 http://localhost:8080 으로 들어갑니다. 빌드 과정은 없습니다.

`index.html`의 파일 이름 뒤 `?v=숫자`는 새로 올렸을 때 브라우저가 옛 파일을 쓰지 않게 하는 표시입니다. 파일을 고쳐 올릴 때 숫자를 하나 올립니다. main 브랜치에 올리면 GitHub Pages가 그대로 보여 줍니다.

## 구조

규칙과 신경망은 C 한 벌입니다. 같은 코드를 훈련할 때는 컴퓨터용으로, 브라우저에서는 WebAssembly로 바꿔 씁니다. 그래서 훈련한 세상과 게임 속 세상이 어긋나지 않습니다.

| 파일 | 하는 일 |
|---|---|
| `core/sim.h` | 규칙: 물건, 함정, 묵이, 등불, 수첩 |
| `core/sense.h` | 도전자가 아는 것. 신경망에 들어가는 숫자는 모두 여기서 나옴 |
| `core/gen.h` | 던전 짓기 |
| `core/plan.h` | 깰 길이 있는지 실제로 걸어서 확인 |
| `core/net.h` | 신경망과 PPO |
| `core/web.c` | 브라우저가 부르는 함수들 |
| `src/core.js` | 위의 것을 WebAssembly로 바꿔 글자로 담은 파일(자동 생성) |
| `src/dungeon.js`, `src/part.js` | 자바스크립트에서 쓰기 쉽게 감싼 것, 페이지와 워커가 함께 쓰게 하는 이음매 |
| `src/maps.js` | 손으로 그린 던전. 글자 그림이라 바로 고칠 수 있음 |
| `src/draw.js`, `src/lane.js` | 그림, 도전자 한 줄 돌리기 |
| `src/shop.js` | 주인 되기 규칙과 점수 |
| `src/learn.js` | 화면 뒤에서 도는 연습(웹 워커) |
| `src/app.js` | 단추와 네 가지 놀이 |
| `data/brains.js` | 훈련 단계별 도전자(자동 생성) |

## 던전 그리기

`src/maps.js`의 글자 그림은 가로 26칸, 세로 16칸입니다.

`#` 벽, `.` 바닥, `+` 잠긴 문, `@` 입구, `*` 국자, `R` 주먹밥, `O` 기름, `S` 식혜, `K` 열쇠, `P` 밀대, `M` 묵이. 소문자는 `key`에 적은 함정입니다. 시험이 모든 던전에 깰 길이 있는지 확인합니다.

## 시험

```sh
npm install
npm test             # 규칙, 신경망, 학습
npm run test:page    # 페이지 전체. 진짜 브라우저 대신 jsdom과 캔버스 라이브러리를 씀
```

## 다시 훈련하기

clang과 lld가 필요합니다.

```sh
./tools/build.sh                                   # 훈련, 성적 재기 프로그램
./out/train out/main 150                             # 1억 5천만 걸음. 4코어 리눅스에서 30분쯤
./out/eval out/main/last.bin maps=1000 tries=20    # 처음 보는 던전 성적
./out/eval out/main/last.bin nolamp=1              # 등불 없이. blind, norice, nopin, nolook, notoss도 있음
./out/eval out/main/last.bin bot=1                 # 배우지 않는 규칙 로봇
./tools/measure.sh out/main                        # 측정 기록의 숫자 한꺼번에
node tools/solo.cjs 1.5                            # 한 던전만 판 도전자
node tools/owner.cjs                                # 솜씨가 다른 가짜 주인의 닷새 장사
node tools/pack.cjs out/main m0,m0.3,m1,m3,m8,m20,m60,last # data/brains.js 만들기
./tools/build-web.sh                               # core/를 고쳤을 때
```

규칙이나 `core/sense.h`를 고치면 담긴 도전자와 맞지 않게 되니 다시 훈련해야 합니다. 학습에는 무작위가 섞여 있어 숫자는 조금씩 달라집니다.
