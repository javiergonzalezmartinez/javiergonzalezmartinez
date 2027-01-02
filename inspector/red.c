// La red y la comparación con las piezas buenas, en C para el navegador. Sin bibliotecas.
// clang --target=wasm32 -O3 -msimd128 -ffast-math -nostdlib -Wl,--no-entry -Wl,--export-dynamic -o red.wasm red.c
#include <wasm_simd128.h>
#define E(n) __attribute__((export_name(#n))) n
typedef unsigned char u8; typedef signed char i8; typedef float f;
extern u8 __heap_base; static unsigned tope = 0;
void *memset(void *d, int c, unsigned long n) { u8 *p = d; while (n--) *p++ = c; return d; }
void *memcpy(void *d, const void *s, unsigned long n) { u8 *p = d; const u8 *q = s; while (n--) *p++ = *q++; return d; }
u8 *E(pide)(unsigned n) { // memoria seguida; se suelta toda de golpe con suelta()
  if (!tope) tope = ((unsigned)&__heap_base + 15) & ~15u;
  unsigned p = tope; tope += (n + 15) & ~15u; unsigned hay = __builtin_wasm_memory_size(0) << 16;
  if (tope > hay && __builtin_wasm_memory_grow(0, (tope - hay + 65535) >> 16) == (unsigned long)-1) { tope = p; return 0; }
  return (u8 *)p;
}
unsigned E(marca)(void) { pide(0); return tope; }
void E(suelta)(unsigned m) { tope = m; }
static inline v128_t corta(v128_t x, int r6) { return r6 ? wasm_f32x4_min(wasm_f32x4_max(x, wasm_f32x4_splat(0)), wasm_f32x4_splat(6)) : x; }
// Convolución 1x1. Datos en orden alto, ancho, canal. Pesos [canal entrada][canal salida], salida múltiplo de 8.
static void punto(const f *x, f *y, int n, int ci, int co, const f *w, const f *b, int r6) {
  for (int p = 0; p < n; p++, x += ci, y += co) for (int o = 0; o < co; o += 8) {
    v128_t a0 = wasm_v128_load(b + o), a1 = wasm_v128_load(b + o + 4); const f *q = w + o;
    for (int i = 0; i < ci; i++, q += co) { v128_t v = wasm_f32x4_splat(x[i]); a0 = wasm_f32x4_add(a0, wasm_f32x4_mul(v, wasm_v128_load(q))); a1 = wasm_f32x4_add(a1, wasm_f32x4_mul(v, wasm_v128_load(q + 4))); }
    wasm_v128_store(y + o, corta(a0, r6)); wasm_v128_store(y + o + 4, corta(a1, r6));
  }
}
// Convolución por canal con relleno SAME para lados pares. Pesos [fila][columna][canal].
static void canal(const f *x, f *y, int H, int W, int c, int k, int s, const f *w, const f *b) {
  int t = s > 1 ? k - s : k - 1, a = t / 2, h = H / s, l = W / s;
  for (int i = 0; i < h; i++) for (int j = 0; j < l; j++) {
    f *o = y + (i * l + j) * c; for (int q = 0; q < c; q += 4) wasm_v128_store(o + q, wasm_v128_load(b + q));
    for (int u = 0; u < k; u++) { int r = i * s + u - a; if (r < 0 || r >= H) continue;
      for (int v = 0; v < k; v++) { int m = j * s + v - a; if (m < 0 || m >= W) continue;
        const f *e = x + (r * W + m) * c, *g = w + (u * k + v) * c;
        for (int q = 0; q < c; q += 4) wasm_v128_store(o + q, wasm_f32x4_add(wasm_v128_load(o + q), wasm_f32x4_mul(wasm_v128_load(e + q), wasm_v128_load(g + q)))); } }
    for (int q = 0; q < c; q += 4) wasm_v128_store(o + q, corta(wasm_v128_load(o + q), 1));
  }
}
static void entrada(const u8 *x, f *y, int H, int W, const f *w, const f *b) { // 3x3, paso 2, de RGBA a 32 canales
  for (int i = 0; i < H / 2; i++) for (int j = 0; j < W / 2; j++) { f *o = y + (i * (W / 2) + j) * 32; for (int q = 0; q < 32; q++) o[q] = b[q];
    for (int u = 0; u < 3; u++) for (int v = 0; v < 3; v++) { int r = i * 2 + u, m = j * 2 + v; if (r >= H || m >= W) continue;
      for (int c = 0; c < 3; c++) { f e = (x[(r * W + m) * 4 + c] - 127.f) / 128.f; const f *g = w + ((u * 3 + v) * 3 + c) * 32; for (int q = 0; q < 32; q++) o[q] += e * g[q]; } }
    for (int q = 0; q < 32; q++) o[q] = o[q] < 0 ? 0 : o[q] > 6 ? 6 : o[q]; }
}
static void media3(const f *x, f *y, int H, int W, int c) { // media 3x3; fuera del borde cuenta como cero
  for (int i = 0; i < H; i++) for (int j = 0; j < W; j++) { f *o = y + (i * W + j) * c; for (int q = 0; q < c; q++) o[q] = 0;
    for (int u = i - 1; u <= i + 1; u++) for (int v = j - 1; v <= j + 1; v++) if (u >= 0 && u < H && v >= 0 && v < W) { const f *e = x + (u * W + v) * c; for (int q = 0; q < c; q++) o[q] += e[q]; }
    for (int q = 0; q < c; q++) o[q] /= 9.f; }
}
static const int BLO[11][5] = {{3,1,1,32,16},{3,2,6,16,24},{3,1,6,24,24},{5,2,6,24,40},{5,1,6,40,40},{3,2,6,40,80},{3,1,6,80,80},{3,1,6,80,80},{5,1,6,80,112},{5,1,6,112,112},{5,1,6,112,112}};
// img: RGBA de W x H. pesos: lo que escribe exporta.py. banco: M x 152, ya en la escala de los rasgos. Devuelve un mapa de W/8 x H/8 distancias.
f *E(mira)(const u8 *img, int W, int H, const f *p, const f *banco, int M, const f *esc) {
  int h = H / 2, l = W / 2; f *A = (f *)pide(W * H * 24 * 4), *B = (f *)pide(W * H * 24 * 4), *C = (f *)pide(W * H * 24 * 4), *F8 = (f *)pide(W * H / 64 * 40 * 4);
  if (!A || !B || !C || !F8) return 0;
  f *x = A, *z = C; entrada(img, x, H, W, p, p + 864); p += 896;
  for (int n = 0; n < 11; n++) { int k = BLO[n][0], s = BLO[n][1], e = BLO[n][2], ci = BLO[n][3], co = BLO[n][4], m = ci * e; const f *d = x;
    if (e > 1) { punto(x, B, h * l, ci, m, p, p + ci * m, 1); p += ci * m + m; d = B; }
    f *t = z; canal(d, t, h, l, m, k, s, p, p + k * k * m); p += k * k * m + m; int h2 = h / s, l2 = l / s;
    if (s == 1 && ci == co) { punto(t, B, h2 * l2, m, co, p, p + m * co, 0); for (int q = 0; q < h2 * l2 * co; q++) x[q] += B[q]; }
    else { f *y = B; punto(t, y, h2 * l2, m, co, p, p + m * co, 0); memcpy(x, y, h2 * l2 * co * 4); }
    p += m * co + co; h = h2; l = l2;
    if (n == 4) memcpy(F8, x, h * l * 40 * 4);
  }
  int a = H / 8, b = W / 8; f *G = B, *K = C; media3(F8, G, a, b, 40); media3(x, K, h, l, 112);
  f *D = A, *R = (f *)pide(a * b * 4); f v[152];
  for (int i = 0; i < a; i++) for (int j = 0; j < b; j++) { const f *g = G + (i * b + j) * 40; for (int q = 0; q < 40; q++) v[q] = g[q] / esc[q];
    f fy = (i + .5f) / 2 - .5f, fx = (j + .5f) / 2 - .5f; if (fy < 0) fy = 0; if (fx < 0) fx = 0; int y0 = fy, x0 = fx, y1 = y0 + 1 < h ? y0 + 1 : y0, x1 = x0 + 1 < l ? x0 + 1 : x0; fy -= y0; fx -= x0;
    const f *k0 = K + (y0 * l + x0) * 112, *k1 = K + (y0 * l + x1) * 112, *k2 = K + (y1 * l + x0) * 112, *k3 = K + (y1 * l + x1) * 112;
    for (int q = 0; q < 112; q++) v[40 + q] = ((1 - fy) * ((1 - fx) * k0[q] + fx * k1[q]) + fy * ((1 - fx) * k2[q] + fx * k3[q])) / esc[40 + q];
    f mejor = 1e30f; const f *o = banco;
    for (int r = 0; r < M; r++, o += 152) { f ac = 0; // se abandona en cuanto ya no puede ser la más parecida
      for (int t = 0; t < 152; t += 8) { v128_t d0 = wasm_f32x4_sub(wasm_v128_load(v + t), wasm_v128_load(o + t)), d1 = wasm_f32x4_sub(wasm_v128_load(v + t + 4), wasm_v128_load(o + t + 4)); v128_t c2 = wasm_f32x4_add(wasm_f32x4_mul(d0, d0), wasm_f32x4_mul(d1, d1)); ac += wasm_f32x4_extract_lane(c2, 0) + wasm_f32x4_extract_lane(c2, 1) + wasm_f32x4_extract_lane(c2, 2) + wasm_f32x4_extract_lane(c2, 3); if (ac > mejor) break; }
      if (ac < mejor) mejor = ac; }
    D[i * b + j] = __builtin_sqrtf(mejor); }
  media3(D, R, a, b, 1); return R;
}
