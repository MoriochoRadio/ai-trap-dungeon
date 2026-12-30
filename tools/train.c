// 훈련: 여러 줄기로 던전을 돌리고 한 뇌를 함께 고칩니다. 사용법은 docs/development.md
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <time.h>
#include "../core/net.h"
#define MAXTH 16
static Shard *S[MAXTH]; static Mind0 *B; static int TH = 4; static Knob K; static pthread_barrier_t bar; static int stage, from, cnt; static float mean, sd; static volatile int quit;
static void *work(void *a) { int k = (int)(long)a; for (;;) { pthread_barrier_wait(&bar); if (quit) return 0; if (stage == 0) collect(S[k], &B->p, &K); else grade(S[k], &B->p, &K, from, cnt, cnt * TH, mean, sd); pthread_barrier_wait(&bar); } }
static void go(int s) { stage = s; pthread_barrier_wait(&bar); pthread_barrier_wait(&bar); }
static void save(const char *dir, const char *name) { const float *w = (const float *)&B->p; for (int i = 0; i < NW; i++) if (!(w[i] - w[i] == 0)) { puts("뇌에 숫자가 아닌 값이 생김"); exit(1); } char p[512]; snprintf(p, 512, "%s/%s.bin", dir, name); FILE *f = fopen(p, "wb"); fwrite(&B->p, 4, NW, f); fclose(f); }
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
int main(int argc, char **argv) {
  if (argc < 3) { puts("train <폴더> <백만 걸음> [key=value...]"); return 1; }
  const char *dir = argv[1]; double total = atof(argv[2]) * 1e6; int seed = 1; K = KNOB; const char *init = 0; double marks[] = {0, .3, 1, 2, 3, 5, 8, 12, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400, 1e9}; int anneal = 1, series = 8; float lr0 = K.lr, ent0;
  for (int i = 3; i < argc; i++) { char *v = strchr(argv[i], '='); if (!v) continue; *v++ = 0; float x = atof(v);
#define OPT(n) else if (!strcmp(argv[i], #n)) K.n = x;
    if (!strcmp(argv[i], "seed")) seed = x; else if (!strcmp(argv[i], "threads")) TH = x; else if (!strcmp(argv[i], "init")) init = v; else if (!strcmp(argv[i], "anneal")) anneal = x; else if (!strcmp(argv[i], "series")) series = x; OPT(gamma) OPT(lam) OPT(clip) OPT(ent) OPT(lr) OPT(vf) OPT(kl) OPT(clear) OPT(death) OPT(news) OPT(door) OPT(take) OPT(tick) OPT(epochs) OPT(mb) else { printf("모르는 값 %s\n", argv[i]); return 1; } }
  lr0 = K.lr; ent0 = K.ent; char cmd[512]; snprintf(cmd, 512, "mkdir -p '%s'", dir); if (system(cmd)) return 1;
  initRays(); B = aligned_alloc(64, (sizeof *B + 63) / 64 * 64); memset(B, 0, sizeof *B); newborn(&B->p, seed); if (init) { FILE *f = fopen(init, "rb"); if (!f || fread(&B->p, 4, NW, f) != NW) { puts("init 못 읽음"); return 1; } fclose(f); }
  pthread_barrier_init(&bar, 0, TH + 1); pthread_t th[MAXTH]; for (int k = 0; k < TH; k++) { S[k] = aligned_alloc(64, (sizeof(Shard) + 63) / 64 * 64); memset(S[k], 0, sizeof(Shard)); openShard(S[k], seed * 1000 + k); S[k]->series = series; pthread_create(&th[k], 0, work, (void *)(long)k); }
  double deaths = 0, tries = 0, steps = 0, t0 = now(), tl = t0; int nm = 0; Tally A; memset(&A, 0, sizeof A); long it = 0; char lp[512]; snprintf(lp, 512, "%s/log.csv", dir); FILE *lg = fopen(lp, "w"); fprintf(lg, "steps,runs,clear,first,late,len,springs,kl,ent,fork,jelly,hunger,lost\n");
  while (steps < total) {
    while (steps >= marks[nm] * 1e6) { char n[32]; snprintf(n, 32, "m%g", marks[nm]); save(dir, n); nm++; char q[512]; snprintf(q, 512, "%s/deaths.csv", dir); FILE *f = fopen(q, "a"); fprintf(f, "%s,%.0f,%.0f,%.0f\n", n, steps, tries, deaths); fclose(f); }
    double f = anneal ? 1 - steps / total : 1; K.lr = lr0 * (0.1 + 0.9 * f); K.ent = ent0 * (0.2 + 0.8 * f);
    go(0); double m = 0, q = 0; for (int k = 0; k < TH; k++) for (int i = 0; i < ROWS; i++) m += S[k]->adv[i]; m /= ROWS * TH; for (int k = 0; k < TH; k++) for (int i = 0; i < ROWS; i++) q += (S[k]->adv[i] - m) * (S[k]->adv[i] - m); mean = m; sd = sqrt(q / (ROWS * TH)) + 1e-6; cnt = K.mb / TH;
    float kl = 0, en = 0; for (int k = 0; k < TH; k++) deal(S[k]);
    for (int ep = 0; ep < K.epochs; ep++) { for (int k = 0; k < TH; k++) { shuffle(S[k]); S[k]->sKL = S[k]->sEnt = S[k]->sV = 0; S[k]->sN = 0; }
      for (from = 0; from + cnt <= ROWS; from += cnt) { go(1); float *g = (float *)&S[0]->g; for (int k = 1; k < TH; k++) { float *h = (float *)&S[k]->g; for (int i = 0; i < NW; i++) { g[i] += h[i]; h[i] = 0; } } adam(B, g, K.lr, 0.5f); }
      float a = 0, b = 0; int n = 0; for (int k = 0; k < TH; k++) { a += S[k]->sKL; b += S[k]->sEnt; n += S[k]->sN; } kl = a / n; en = b / n; if (kl > K.kl) break; }
    steps += ROWS * TH; it++; for (int k = 0; k < TH; k++) { tries += S[k]->tl.runs; deaths += S[k]->tl.runs - S[k]->tl.clears; int *a = (int *)&A, *b = (int *)&S[k]->tl; for (unsigned i = 0; i < sizeof(Tally) / 4; i++) a[i] += b[i]; memset(&S[k]->tl, 0, sizeof(Tally)); }
    if (now() - tl > 15 || steps >= total) { tl = now(); float r = A.runs + 1e-3; printf("%6.1fM %5.0fk/s  깸 %4.1f%% 첫도전 %4.1f%% 5번째+ %4.1f%% 길이 %3.0f 함정 %.2f | 포크 %2.0f 묵이 %2.0f 배고픔 %2.0f 헤맴 %2.0f | kl %.4f ent %.2f |", steps / 1e6, steps / 1e3 / (now() - t0), 100 * A.clears / r, 100. * A.firstClear / (A.first + 1e-3), 100. * A.lateClear / (A.late + 1e-3), A.len / r, A.springs / r, 100 * A.why[1] / r, 100 * A.why[2] / r, 100 * A.why[3] / r, 100 * A.why[4] / r, kl, en);
      static const char *N[] = {"", "", "", "", "먹", "던", "기", "식", "밀", "줍", "살", "등"}; for (int a = 4; a < NACT; a++) printf(" %s%.1f", N[a], A.use[a] / r); puts(""); fflush(stdout);
      fprintf(lg, "%.0f,%d,%.4f,%.4f,%.4f,%.1f,%.2f,%.4f,%.3f,%.3f,%.3f,%.3f,%.3f\n", steps, A.runs, A.clears / r, A.firstClear / (A.first + 1e-3), A.lateClear / (A.late + 1e-3), A.len / r, A.springs / r, kl, en, A.why[1] / r, A.why[2] / r, A.why[3] / r, A.why[4] / r); fflush(lg); memset(&A, 0, sizeof A); }
  }
  save(dir, "last"); { char q[512]; snprintf(q, 512, "%s/deaths.csv", dir); FILE *f = fopen(q, "a"); fprintf(f, "last,%.0f,%.0f,%.0f\n", steps, tries, deaths); fclose(f); } return 0;
}
