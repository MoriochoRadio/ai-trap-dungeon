#!/bin/sh
# 측정 기록에 쓴 숫자를 한꺼번에: ./tools/measure.sh out/폴더  (결과는 그 폴더의 measure.txt)
cd "$(dirname "$0")/.."; D=$1; O=$D/measure.txt; : > $O
echo "== 단계별, 처음 보는 던전 1000개" >> $O
for m in m0 m0.3 m1 m3 m8 m20 m60 last; do [ -f $D/$m.bin ] && ./out/eval $D/$m.bin maps=1000 tries=20 >> $O; done
echo "== 하나씩 빼 보기(다 훈련한 도전자, 던전 1000개 10번씩)" >> $O
for o in maps=1000 nolamp=1 blind=1 norice=1 nopin=1 noitem=1 notoss=1 nolook=1; do echo "$o $(./out/eval $D/last.bin maps=1000 tries=10 $o)" >> $O; done
echo "== 규칙 로봇" >> $O; ./out/eval $D/last.bin maps=1000 tries=10 bot=1 >> $O
echo "== 손으로 그린 던전" >> $O; node tools/exam-maps.cjs $D/m1.bin $D/m8.bin $D/last.bin >> $O
