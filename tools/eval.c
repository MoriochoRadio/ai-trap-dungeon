// 성적 재기: 훈련에 안 쓴 씨앗의 던전에서, 같은 던전에 몇 번째 들어갔을 때 깨는지까지.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../core/net.h"
static Net N; static Plan P; static Env E; static Mind M;
int main(int argc, char **argv) {
  if (argc < 2) return 1; int maps = 400, tries = 10, seed0 = 900000000; float sharp = 1; int nolamp = 0, blind = 0, norice = 0, nopin = 0, noitem = 0, notoss = 0, nolook = 0; Taste T; int taste = 0; const char *file = argv[1];
  for (int i = 2; i < argc; i++) { char *v = strchr(argv[i], '='); *v++ = 0;
#define O(n) if (!strcmp(argv[i], #n)) n = atof(v);
    O(maps) O(tries) O(seed0) O(sharp) O(nolamp) O(blind) O(norice) O(nopin) O(noitem) O(notoss) O(nolook) }
  FILE *f = fopen(file, "rb"); if (!f || fread(&N, 4, NW, f) != NW) return 2; fclose(f); (void)T; (void)taste;
  u32 r = 77; int ok[64] = {0}, why[6] = {0}, wl[6] = {0}; long len = 0, spr = 0, n = 0; int ever = 0; double use[NACT] = {0};
  for (int k = 0; k < maps; k++) {
    Map m; beatable(&P, &m, seed0 + k, 0); if (norice || nopin || noitem) { int c = 0; for (int i = 0; i < m.ni; i++) { int t = m.it[i].type; if ((norice && t == RICE) || (nopin && t == PIN) || (noitem && t != KEY)) continue; m.it[c++] = m.it[i]; } m.ni = c; }
    E.noLamp = nolamp; E.blindBook = blind; enter(&E, &m, seed0 + k * 7 + 3); int any = 0;
    for (int t = 0; t < tries; t++) { if (t) begin(&E); while (!E.over) { float x[NIN] __attribute__((aligned(32))), p[NACT]; Act a; think(&E, &M); observe(&E, &M, x); forward(&N, x, &a); u32 g = legal(&E); if (notoss) g &= ~(1u << A_TOSS); if (nolook) { g &= ~(1u << A_LOOK); if (!g) g = 1u << A_LOOK; } soft(a.o, g, sharp, p); step(&E, draw(p, &r)); }
      ok[t] += E.over == CLEARED; any |= E.over == CLEARED; why[E.over]++; if (t >= tries / 2) wl[E.over]++; len += E.t; spr += E.springs; n++; for (int i = 0; i < NACT; i++) use[i] += E.use[i]; }
    ever += any; }
  printf("%s 던전 %d개: ", file, maps); for (int t = 0; t < tries; t++) printf("%d ", 100 * ok[t] / maps); printf("%% | 한 번이라도 깬 던전 %.1f%% | 길이 %.0f 함정 %.2f | 포크 %.0f 묵이 %.0f 배고픔 %.0f 헤맴 %.0f |", 100. * ever / maps, (double)len / n, (double)spr / n, 100. * why[1] / n, 100. * why[2] / n, 100. * why[3] / n, 100. * why[4] / n);
  for (int i = 4; i < NACT; i++) printf(" %.2f", use[i] / n); printf(" | 뒤쪽 절반 포크 %d 묵이 %d 배고픔 %d 헤맴 %d 깸 %d\n", wl[1], wl[2], wl[3], wl[4], wl[5]); return 0;
}
