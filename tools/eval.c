// 성적 재기: 훈련에 안 쓴 씨앗의 던전에서, 같은 던전에 몇 번째 들어갔을 때 깨는지까지.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "../core/net.h"
static Net N; static Plan P; static Env E; static Mind M;
// 견줘 볼 규칙 로봇: 사람이 적어 준 순서대로만 움직임(배우지 않음)
static int robot(const Env *e, const Mind *K, u32 ok) {
  int k; if (e->hp <= 50 && ok >> A_DRINK & 1) return A_DRINK; if (e->food < 60 && ok >> A_EAT & 1) return A_EAT; if (e->oil < 8 && ok >> A_OIL & 1) return A_OIL; if (ok >> A_PIN & 1 && pinTarget(e, &k) >= 0 && k == 0) return A_PIN; if (ok >> A_TAKE & 1 && !K->bait[e->pos]) return A_TAKE; if (e->stuck) return A_LOOK;
  static const int order[] = {C_GOAL, C_ITEM + KEY, C_DOOR, C_ITEM + RICE, C_ITEM + SIKHYE, C_ITEM + PIN, C_ITEM + OIL, C_EDGE};
  for (int b = 0; b < 2; b++) for (int i = 0; i < 8; i++) { int c = order[i]; if (c == C_DOOR && !e->bag[KEY]) continue; if (c >= C_ITEM && e->nbag >= BAG) continue; const Paths *P = b ? &K->bold : &K->safe; int at = P->at[c]; if (at >= 0 && P->dir[at] < 4 && ok >> P->dir[at] & 1) return P->dir[at]; }
  return A_LOOK;
}
int main(int argc, char **argv) {
  if (argc < 2) return 1; int maps = 400, tries = 10, seed0 = 900000000; float sharp = 1; int nolamp = 0, blind = 0, norice = 0, nopin = 0, noitem = 0, notoss = 0, nolook = 0, bot = 0; Taste T; int taste = 0; const char *file = argv[1];
  for (int i = 2; i < argc; i++) { char *v = strchr(argv[i], '='); *v++ = 0;
#define O(n) if (!strcmp(argv[i], #n)) n = atof(v);
    O(maps) O(tries) O(seed0) O(sharp) O(nolamp) O(blind) O(norice) O(nopin) O(noitem) O(notoss) O(nolook) O(bot) }
  FILE *f = fopen(file, "rb"); if (!f || fread(&N, 4, NW, f) != NW) return 2; fclose(f); (void)T; (void)taste;
  u32 r = 77; int ok[64] = {0}, why[6] = {0}, wl[6] = {0}; long len = 0, spr = 0, n = 0; int ever = 0; double use[NACT] = {0};
  for (int k = 0; k < maps; k++) {
    Map m; beatable(&P, &m, seed0 + k, 0); if (norice || nopin || noitem) { int c = 0; for (int i = 0; i < m.ni; i++) { int t = m.it[i].type; if ((norice && t == RICE) || (nopin && t == PIN) || (noitem && t != KEY)) continue; m.it[c++] = m.it[i]; } m.ni = c; }
    E.noLamp = nolamp; E.blindBook = blind; enter(&E, &m, seed0 + k * 7 + 3); int any = 0;
    for (int t = 0; t < tries; t++) { if (t) begin(&E); while (!E.over) { float x[NIN] __attribute__((aligned(32))), p[NACT]; Act a; think(&E, &M); observe(&E, &M, x); forward(&N, x, &a); u32 g = legal(&E); if (notoss) g &= ~(1u << A_TOSS); if (nolook) { g &= ~(1u << A_LOOK); if (!g) g = 1u << A_LOOK; } soft(a.o, g, sharp, p); step(&E, bot ? robot(&E, &M, g) : draw(p, &r)); }
      ok[t] += E.over == CLEARED; any |= E.over == CLEARED; why[E.over]++; if (t >= tries / 2) wl[E.over]++; len += E.t; spr += E.springs; n++; for (int i = 0; i < NACT; i++) use[i] += E.use[i]; }
    ever += any; }
  printf("%s 던전 %d개: ", file, maps); for (int t = 0; t < tries; t++) printf("%d ", 100 * ok[t] / maps); printf("%% | 한 번이라도 깬 던전 %.1f%% | 길이 %.0f 함정 %.2f | 포크 %.0f 묵이 %.0f 배고픔 %.0f 헤맴 %.0f |", 100. * ever / maps, (double)len / n, (double)spr / n, 100. * why[1] / n, 100. * why[2] / n, 100. * why[3] / n, 100. * why[4] / n);
  for (int i = 4; i < NACT; i++) printf(" %.2f", use[i] / n); printf(" | 뒤쪽 절반 포크 %d 묵이 %d 배고픔 %d 헤맴 %d 깸 %d\n", wl[1], wl[2], wl[3], wl[4], wl[5]); return 0;
}
