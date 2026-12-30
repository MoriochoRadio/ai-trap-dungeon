#!/bin/sh
# 훈련과 성적 재기 프로그램을 만듭니다. clang이 필요합니다.
set -e; cd "$(dirname "$0")/.."; mkdir -p out
F="-O3 -march=native -ffast-math -mrecip=none -fno-finite-math-only -Wall -Wno-unused -Wno-missing-braces"
clang $F tools/train.c -o out/train -lpthread -lm
clang $F tools/eval.c -o out/eval
