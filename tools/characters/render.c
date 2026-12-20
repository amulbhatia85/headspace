// Headspace character renderer. Sculpts each character as a signed distance
// field and lights it like a studio portrait. Output is raw RGBA on stdout.
//
//   gcc -O3 -march=native -ffast-math -fopenmp render.c -lm -o render
//   ./render head <character> <mood> <yaw> <size> <samples> > out.rgba
//   ./render body <kit> <pose> 0 <size> <samples> > out.rgba
//   ./render hero <character> 0 <yaw> <size> <samples> > out.rgba
//
// One unit is the head radius. X is right, Y is up, Z faces the camera.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { V r = {x, y, z}; return r; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static inline V mulv(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { return mul(a, 1.f / (len(a) + 1e-9f)); }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline V mixv(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static inline float step01(float a, float b, float x) { float t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0) / k; return fminf(a, b) - h * h * k * .25f; }
static inline float smax(float a, float b, float k) { return -smin(-a, -b, k); }
static V hex(unsigned c) { return v(powf(((c >> 16) & 255) / 255.f, 2.2f), powf(((c >> 8) & 255) / 255.f, 2.2f), powf((c & 255) / 255.f, 2.2f)); }
static inline V rotY(V p, float a) { float c = cosf(a), s = sinf(a); return v(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
static inline V rotX(V p, float a) { float c = cosf(a), s = sinf(a); return v(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
static inline V rotZ(V p, float a) { float c = cosf(a), s = sinf(a); return v(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }

static inline float hash3(int x, int y, int z) {
  unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u + (unsigned)z * 2147483647u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return ((h ^ (h >> 16)) & 0xffff) / 65535.f;
}
static float noise(V p) {
  int x = (int)floorf(p.x), y = (int)floorf(p.y), z = (int)floorf(p.z);
  float fx = p.x - x, fy = p.y - y, fz = p.z - z;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
#define H(a, b, c) hash3(x + a, y + b, z + c)
  return mixf(mixf(mixf(H(0,0,0), H(1,0,0), fx), mixf(H(0,1,0), H(1,1,0), fx), fy),
              mixf(mixf(H(0,0,1), H(1,0,1), fx), mixf(H(0,1,1), H(1,1,1), fx), fy), fz);
#undef H
}
static float fbm(V p) { return noise(p) * .55f + noise(mul(p, 2.1f)) * .28f + noise(mul(p, 4.3f)) * .17f; }

// ---- primitives
static inline float sph(V p, V c, float r) { return len(sub(p, c)) - r; }
static inline float ell(V p, V c, V r) {
  V q = sub(p, c);
  float k0 = len(v(q.x / r.x, q.y / r.y, q.z / r.z)), k1 = len(v(q.x / (r.x * r.x), q.y / (r.y * r.y), q.z / (r.z * r.z)));
  return k0 * (k0 - 1) / (k1 + 1e-6f);
}
static inline float cone(V p, V a, V b, float r1, float r2) { // tapered capsule
  V ba = sub(b, a), pa = sub(p, a);
  float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1);
  return len(sub(pa, mul(ba, h))) - mixf(r1, r2, h);
}
static inline float box(V p, V c, V b, float r) {
  V q = sub(p, c);
  q = v(fabsf(q.x) - b.x + r, fabsf(q.y) - b.y + r, fabsf(q.z) - b.z + r);
  return len(v(fmaxf(q.x, 0), fmaxf(q.y, 0), fmaxf(q.z, 0))) + fminf(fmaxf(q.x, fmaxf(q.y, q.z)), 0) - r;
}
static inline float torusY(V p, float R, float r) { float q = sqrtf(p.x * p.x + p.z * p.z) - R; return sqrtf(q * q + p.y * p.y) - r; }
// A lock of hair: a curved, tapered tube, flattened a little.
static float lock(V p, V a, V b, V c, float r) {
  float best = 9;
  V last = a;
  if (len(sub(p, b)) > len(sub(a, c)) + r + .5f) return len(sub(p, b)) - len(sub(a, c)) - r;
  for (int i = 1; i <= 5; i++) {
    float t = i / 5.f, u = 1 - t, t0 = (i - 1) / 5.f;
    V q = add(add(mul(a, u * u), mul(b, 2 * u * t)), mul(c, t * t));
    float w0 = sinf(3.1416f * (.22f + t0 * .76f)), w1 = sinf(3.1416f * (.22f + t * .76f));
    best = fminf(best, cone(p, last, q, r * w0 + .004f, r * w1 + .004f));
    last = q;
  }
  return best;
}

// ---- materials
enum { M_SKIN, M_EYE, M_LID, M_BROW, M_LIP, M_MOUTH, M_TEETH, M_TONGUE, M_HAIR, M_HAIR2, M_CLOTH, M_CLOTH2, M_PLASTIC, M_PLASTIC2,
  M_METAL, M_GOLD, M_GLASS, M_GLOW, M_GLOW2, M_STONE, M_MOSS, M_SCREEN, M_RUBBER, M_JERSEY, M_JERSEY2, M_SLEEVE, M_SHOE, M_SOLE, M_LEAF,
  M_ARMOR, M_ARMOR2, M_TRIM, M_BONE, M_VOID, M_VISOR, M_FLAME, M_CREST };

enum { MILO, EMBER, BODO, MOSS, ZURI, TORU, TARA, BOLT,
  ONI, SKULL, TITAN, DRAKE, GLADIATOR, WARLORD, NITRO, MAGMA, SENTINEL, SHARK, KNIGHT };
enum { CALM, BLINK, FOCUS, AIR, HAPPY, SAD, SHOCK };

typedef struct {
  V skin, lip, iris, hair, hair2, brow;
  float jaw, chin, cheek, nose, lips, lash, browW, eyeR, eyeX, scale, offY;
} Look;
static Look L;
static int who, mood;
static float upper, lower, tilt, browUp, browTilt, smile, open_, mouthW, cheekUp, irisSize, gazeX, gazeY;

static void setup(int id, int m, float yaw) {
  who = id; mood = m;
  Look base = { hex(0xd69a6e), hex(0xb5624f), hex(0x8a5a22), hex(0x2b1a12), hex(0x4a2d1c), hex(0x20130d),
    1, 1, 1, 1, 1, .5f, 1, .262f, .365f, 1, 0 };
  L = base;
  switch (id) {
    case MILO: L.skin = hex(0xd49a6c); L.lip = hex(0xb8685a); L.iris = hex(0x9a5f1e); L.hair = hex(0x2a1810); L.hair2 = hex(0x6b4126); L.browW = 1.25f; L.jaw = 1.08f; break;
    case EMBER: L.skin = hex(0xf0bd98); L.lip = hex(0xd0574f); L.iris = hex(0x2f9b5b); L.hair = hex(0xd23a0e); L.hair2 = hex(0xffa621); L.brow = hex(0x8c2a0c); L.jaw = .86f; L.chin = .8f; L.nose = .78f; L.lips = 1.35f; L.lash = 1; L.browW = .7f; L.eyeR = .285f; break;
    case BODO: L.skin = hex(0xe8b295); L.lip = hex(0xb96a5c); L.iris = hex(0x3fa4dc); L.hair = hex(0xdfe8ee); L.hair2 = hex(0xffffff); L.brow = hex(0xcfd9e0); L.jaw = 1.14f; L.nose = 1.35f; L.browW = 1.7f; L.eyeR = .24f; break;
    case MOSS: L.iris = hex(0xffa51f); L.skin = hex(0x8d958a); L.jaw = 1.2f; L.nose = 1.3f; L.eyeR = .25f; break;
    case ZURI: L.skin = hex(0x7a4a30); L.lip = hex(0x8f3d4f); L.iris = hex(0x9a5bea); L.hair = hex(0x2b1140); L.hair2 = hex(0x9a3fe0); L.brow = hex(0x160a14); L.jaw = .88f; L.chin = .82f; L.nose = .95f; L.lips = 1.6f; L.lash = 1; L.browW = .75f; L.eyeR = .285f; break;
    case TORU: L.skin = hex(0xe0aa7c); L.lip = hex(0xb4695a); L.iris = hex(0x3a2413); L.hair = hex(0x14100f); L.hair2 = hex(0x2a2220); L.brow = hex(0x120c0a); L.jaw = 1.04f; L.nose = .95f; L.browW = 1.35f; break;
    case TARA: L.skin = hex(0xb87648); L.lip = hex(0xa8483f); L.iris = hex(0x5a3414); L.hair = hex(0x1a0f0d); L.hair2 = hex(0x3d241b); L.brow = hex(0x170c09); L.jaw = .88f; L.chin = .82f; L.nose = .84f; L.lips = 1.3f; L.lash = 1; L.browW = .85f; L.eyeR = .285f; L.scale = 1.10f; break;
    case BOLT: L.iris = hex(0x35e4ff); break;
    case ONI: L.iris = hex(0xffb020); break;
    case SKULL: L.iris = hex(0x5dff8a); break;
    case TITAN: L.iris = hex(0xff7a1a); break;
    case DRAKE: L.iris = hex(0xffd02a); break;
    case GLADIATOR: L.iris = hex(0xffe0a0); break;
    case WARLORD: L.iris = hex(0x6fd8ff); break;
    case NITRO: L.iris = hex(0xff3fa8); break;
    case MAGMA: L.iris = hex(0xffc23a); break;
    case SENTINEL: L.iris = hex(0xff3030); break;
    case SHARK: L.iris = hex(0xffffff); break;
    case KNIGHT: L.iris = hex(0xb06bff); break;
  }
  upper = .58f; lower = -.50f; tilt = 0; browUp = 0; browTilt = 0; smile = .55f; open_ = 0; mouthW = .27f; cheekUp = 0; irisSize = 1;
  gazeX = yaw * .62f; gazeY = .13f;
  switch (m) {
    case BLINK: upper = -.36f; lower = -.46f; break;
    case FOCUS: upper = .34f; lower = -.36f; tilt = .30f; browUp = -.075f; browTilt = .36f; smile = .12f; mouthW = .24f; gazeY = .16f; break;
    case AIR: upper = .78f; lower = -.56f; browUp = .07f; smile = .5f; open_ = .115f; mouthW = .22f; gazeY = .24f; break;
    case HAPPY: upper = .50f; lower = -.16f; browUp = .08f; smile = 1.1f; open_ = .165f; mouthW = .34f; cheekUp = 1; break;
    case SAD: upper = .28f; lower = -.5f; tilt = -.24f; browUp = .02f; browTilt = -.40f; smile = -.85f; mouthW = .21f; gazeY = -.22f; break;
    case SHOCK: upper = .95f; lower = -.74f; browUp = .12f; browTilt = -.14f; smile = -.1f; open_ = .17f; mouthW = .135f; irisSize = .72f; break;
  }
}

// ---- head
static float skull(V p) {
  V q = v(fabsf(p.x), p.y, p.z);
  if (who == MOSS) {
    float d = box(p, v(0, .12f, -.02f), v(.90f, .82f, .80f), .42f);
    d = smin(d, box(p, v(0, -.50f, .14f), v(.80f, .42f, .74f), .24f), .16f);
    d = smin(d, cone(q, v(.06f, .33f, .80f), v(.56f, .33f, .66f), .16f, .13f), .10f);
    d = smin(d, box(p, v(0, -.14f, .86f), v(.17f, .20f, .20f), .09f), .07f);
    return d + (fbm(mul(p, 3.4f)) - .5f) * .085f;
  }
  float d = ell(p, v(0, .16f, -.08f), v(.93f, .88f, .94f));
  d = smin(d, ell(p, v(0, -.36f, .14f), v(.72f * L.jaw, .58f, .70f)), .34f);
  d = smin(d, sph(q, v(.43f, -.25f + cheekUp * .07f, .50f), .27f * L.cheek + cheekUp * .03f), .30f);
  d = smin(d, sph(p, v(0, -.80f, .52f), .17f * L.chin), .30f);
  if (L.jaw > 1) d = smin(d, cone(q, v(.50f * L.jaw, -.50f, .16f), v(0, -.80f, .48f), .15f, .14f), .28f);
  // Brow bone, then sockets pressed in below it.
  d = smin(d, cone(q, v(0, .33f, .82f), v(.58f, .32f, .58f), .085f, .06f), .14f);
  d = smax(d, -sph(q, v(L.eyeX, .03f, 1.02f), .235f), .20f);
  // Nose: bridge, tip and wings.
  float n = L.nose;
  float nose = cone(p, v(0, .14f, .80f), v(0, -.19f, .99f), .055f * n, .085f * n);
  nose = smin(nose, sph(p, v(0, -.215f, 1.0f), .108f * n), .07f);
  nose = smin(nose, sph(q, v(.095f * n, -.245f, .93f), .068f * n), .05f);
  nose = smax(nose, -sph(q, v(.05f * n, -.315f, .995f), .030f * n), .03f);
  d = smin(d, nose, .085f);
  return d;
}

static float depthMap[96][96];
static float surfZ(float x, float y) {
  float u = clampf((x + 1) * 47.5f, 0, 94.99f), w = clampf((y + 1) * 47.5f, 0, 94.99f);
  int i = (int)u, j = (int)w; float a = u - i, b = w - j;
  return mixf(mixf(depthMap[j][i], depthMap[j][i + 1], a), mixf(depthMap[j + 1][i], depthMap[j + 1][i + 1], a), b);
}
static void buildDepth(void) {
  for (int j = 0; j < 96; j++) for (int i = 0; i < 96; i++) {
    float z = 1.5f, x = i / 47.5f - 1, y = j / 47.5f - 1;
    for (int k = 0; k < 70 && z > -.4f; k++) { float d = skull(v(x, y, z)); if (d < .001f) break; z -= d * .9f; }
    depthMap[j][i] = z;
  }
}

static inline void put(float *d, int *m, float x, int id) { if (x < *d) { *d = x; *m = id; } }

static const float MY = -.475f;
static float mouthLine(float x) { float t = x / mouthW; return MY + smile * .085f * (t * t - .35f); }
static float mouthOpen(float x) { float t = x / mouthW; return open_ * sqrtf(fmaxf(0, 1 - t * t)) * (mood == HAPPY ? 1 - .15f * t * t : 1); }

#define EZ (who == MOSS ? .66f : .640f)
static float lidU(V e, int side) { return side * tilt * .55f * e.x + cosf(upper) * e.y - sinf(upper) * e.z + e.x * e.x * .55f - side * e.x * .05f; }
static float lidL(V e) { return cosf(lower) * e.y - sinf(lower) * e.z - e.x * e.x * .45f; }

static void face(V p, float *d, int *m) {
  V q = v(fabsf(p.x), p.y, p.z);
  float s = skull(p);
  int skinMat = who == MOSS ? M_STONE : M_SKIN;
  // Ears.
  if (who != MOSS && who != TARA && who != TORU) {
    V e = rotY(sub(q, v(.90f, -.06f, -.06f)), -.45f);
    float ear = ell(e, v(.05f, 0, 0), v(.075f, .22f, .15f));
    ear = smax(ear, -ell(e, v(.10f, .02f, .03f), v(.05f, .145f, .085f)), .04f);
    s = smin(s, ear, .07f);
  }
  // Mouth opening.
  float x = clampf(p.x, -mouthW, mouthW), yc = mouthLine(x), o = mouthOpen(x);
  float front = surfZ(x, yc);
  if (open_ > 0 && p.z > .2f) {
    float gap = fabsf(p.y - yc + (mood == HAPPY ? o * .35f : 0)) - o;
    float side = fabsf(p.x) - mouthW;
    float cav = fmaxf(fmaxf(gap, side), front - .34f - p.z);
    s = smax(s, -cav, .025f);
  }
  for (int side = -1; side <= 1; side += 2) {
    V e = sub(p, v(side * L.eyeX, .02f, EZ));
    if (len(e) > L.eyeR + .3f) continue;
    float shell = len(e) - L.eyeR - .020f, hu = lidU(e, side), hl = lidL(e);
    s = smin(s, smax(shell, -hu, .016f), .055f);
    s = smin(s, smax(shell + .009f, hl, .016f), .075f);
  }
  put(d, m, s, skinMat);
  if (open_ > 0) {
    put(d, m, fmaxf(s - .02f, sph(p, v(0, MY - .03f, front - .42f), .30f)), M_MOUTH);
    float lift = mood == HAPPY ? o * .35f : 0;
    float teeth = fmaxf(fabsf(p.z - (front - .115f)) - .035f, fabsf(p.y - (yc - lift + o - .030f)) - .052f);
    if (mood == HAPPY || mood == AIR) put(d, m, fmaxf(teeth, fabsf(p.x) - mouthW * .98f) - .008f, M_TEETH);
    put(d, m, ell(p, v(0, MY - open_ - lift * .9f + .02f, front - .20f), v(mouthW * .62f, .07f, .20f)), M_TONGUE);
  }
  // Lips.
  if (who != MOSS) {
    float t = x / mouthW, taper = sqrtf(fmaxf(0, 1 - t * t * .96f));
    float lift = mood == HAPPY ? o * .35f : 0;
    float r = .030f * taper * (.75f + .25f * L.lips) + .004f, zl = front - .006f;
    float cup = .010f * L.lips * (1 - fabsf(fabsf(t) - .28f) * 2);
    float up = len(sub(p, v(x, yc - lift + o + .023f * taper * L.lips + cup * taper, zl))) - r * .92f;
    float lo = len(sub(p, v(x, yc - lift - o - .030f * taper * L.lips, zl - .002f))) - r * 1.18f * (.8f + .2f * L.lips);
    put(d, m, fminf(up, lo), M_LIP);
  }
  // Eyes and lids.
  for (int side = -1; side <= 1; side += 2) {
    V c = v(side * L.eyeX, .02f, EZ);
    V e = sub(p, c);
    float ball = len(e) - L.eyeR;
    if (ball > .25f) { if (ball < *d) *d = ball; continue; }
    put(d, m, ball, M_EYE);
    float shell = len(e) - L.eyeR - .020f, hu = lidU(e, side);
    if (who == MOSS) continue;
    // Lashes ride the upper lid.
    float edge = fabsf(hu) , lash = fmaxf(sqrtf(edge * edge + (shell - .004f) * (shell - .004f)) - (.010f + .012f * L.lash), -e.z);
    put(d, m, lash, M_BROW);
    if (L.lash > .8f) {
      // A winged outer corner.
      float r = L.eyeR + .02f, yl = sinf(upper) * .62f * r;
      put(d, m, cone(e, v(side * r * .72f, yl, r * .55f), v(side * (r * .72f + .115f), yl + .075f, r * .28f), .020f, .003f), M_BROW);
    }
    // Brow: a thick, tapered arc sitting on the skin.
    float bx = clampf(p.x * side, .13f, .60f), bt = (bx - .13f) / .47f;
    float by = .335f + browUp + sinf(bt * 2.6f + .25f) * .062f + (bt - .5f) * .22f * browTilt - (bt > .7f ? (bt - .7f) * .16f : 0);
    float bz = surfZ(bx, by) + .006f;
    V bq = sub(p, v(side * bx, by, bz));
    bq.y *= .78f;
    put(d, m, len(bq) - .040f * L.browW * sinf(3.1416f * (.24f + bt * .68f)), M_BROW);
  }
}

static float cap(V p, float grow, V c, float tiltX) { // hair cap above a slanted hairline
  float shell = ell(p, v(0, .17f, -.10f), v(.93f + grow, .89f + grow, .95f + grow));
  V n = norm(v(0, 1, tiltX));
  return smax(shell, -dot(sub(p, c), n), .05f);
}

static void gear(V p, float *d, int *m) {
  V q = v(fabsf(p.x), p.y, p.z);
  float h = 9;
  switch (who) {
    case MILO: {
      h = cap(p, .035f, v(0, .40f, .55f), -.85f);
      // Textured quiff, swept up and to the side.
      for (int i = 0; i < 6; i++) {
        float t = i / 5.f - .5f, w = hash3(i, 3, 1) - .5f;
        h = smin(h, lock(p, v(t * 1.16f, .60f - t * t * .5f, .64f - t * t * .9f), v(t * 1.25f + .02f, 1.02f + w * .06f, .86f - t * t * .9f), v(t * 1.15f + .30f, 1.40f - t * t * 1.0f + w * .12f, .40f + w * .1f), .235f), .04f);
        h = smin(h, lock(p, v(t * 1.20f, .88f - t * t * .5f, .22f), v(t * 1.28f, 1.22f - t * t * .6f, .22f), v(t * 1.22f + .26f, 1.34f - t * t * 1.0f + w * .1f, -.18f), .235f), .04f);
        h = smin(h, lock(p, v(t * 1.2f, .86f - t * t * .4f, -.2f), v(t * 1.3f, 1.12f - t * t * .6f, -.35f), v(t * 1.2f + .12f, .98f - t * t * .7f, -.75f), .18f), .035f);
      }
      put(d, m, h, M_HAIR);
      V b = rotX(sub(p, v(0, .43f, -.06f)), .20f);
      float ring = sqrtf(b.x * b.x * 1.02f + b.z * b.z) - .955f;
      float band = sqrtf(fmaxf(0, ring * ring + fmaxf(fabsf(b.y) - .085f, 0) * fmaxf(fabsf(b.y) - .085f, 0))) - .040f;
      put(d, m, band, fabsf(b.y) < .028f ? M_CLOTH2 : M_CLOTH);
      break;
    }
    case EMBER: {
      h = cap(p, .06f, v(0, .50f, .52f), -.70f);
      // A crown of flame-shaped locks.
      for (int i = 0; i < 5; i++) {
        float t = i / 4.f - .5f, w = hash3(i, 7, 2) - .5f;
        float tall = 1.62f - fabsf(t - .08f) * 1.15f + (i % 2 ? -.10f : .06f);
        h = smin(h, lock(p, v(t * 1.25f, .62f - t * t * .7f, .52f - t * t * 1.2f), v(t * 1.95f - .10f, 1.00f - t * t * .6f, .86f - t * t * 1.5f), v(t * 1.75f + .24f, tall, .22f + w * .1f), .31f), .05f);
        h = smin(h, lock(p, v(t * 1.45f, .68f - t * t * .6f, -.05f), v(t * 2.15f - .06f, 1.10f - t * t * .7f, .05f), v(t * 2.0f + .20f, tall - .16f - w * .1f, -.34f), .33f), .05f);
      }
      // A swept fringe across the forehead.
      h = smin(h, lock(p, v(-.30f, .80f, .62f), v(.14f, .86f, .98f), v(.66f, .34f, .70f), .20f), .04f);
      h = smin(h, lock(p, v(-.22f, .78f, .62f), v(-.52f, .74f, .84f), v(-.80f, .26f, .52f), .18f), .04f);
      for (int i = 0; i < 3; i++) h = smin(h, lock(q, v(.78f, .40f - i * .14f, .40f - i * .22f), v(1.02f + i * .03f, .10f - i * .16f, .46f - i * .25f), v(.80f + i * .09f, -.50f - i * .10f, .48f - i * .30f), .175f), .05f);
      put(d, m, h, M_HAIR);
      put(d, m, sph(q, v(1.0f, -.36f, .02f), .055f), M_GOLD);
      break;
    }
    case BODO: {
      // Full beard and moustache.
      float beard = smax(ell(p, v(0, -.52f, .18f), v(.80f, .62f, .74f)), dot(sub(p, v(0, -.33f, .5f)), norm(v(0, 1, -.15f))) , .06f);
      beard = smax(beard, -ell(p, v(0, -.30f, .95f), v(.34f, .15f + open_ * .3f, .5f)), .06f);
      beard = smax(beard, -ell(p, v(0, MY + .0f, 1.0f), v(mouthW * .95f, .075f + open_, .4f)), .05f);
      for (int i = 0; i < 9; i++) {
        float t = i / 8.f - .5f, w = hash3(i, 5, 5) - .5f;
        beard = smin(beard, lock(p, v(t * 1.35f, -.48f - (.25f - t * t) * .9f, .74f - t * t * 1.5f), v(t * 1.45f, -.86f + t * t * .6f, .80f - t * t * 1.4f), v(t * .75f, -1.16f + t * t * 1.2f + w * .07f, .58f - t * t), .17f), .04f);
      }
      put(d, m, beard, M_HAIR);
      float lift = cheekUp * .04f;
      put(d, m, lock(q, v(.02f, -.335f, .985f), v(.20f, -.32f + lift, .97f), v(.43f, -.455f + lift * 2, .72f), .085f), M_HAIR);
      // Knitted beanie with a folded brim and pompom.
      V b = rotX(sub(p, v(0, .36f, -.04f)), .16f);
      float knit = sinf(atan2f(b.x, b.z) * 34) * .011f;
      float dome = smax(ell(b, v(0, .02f, -.03f), v(1.02f, .98f, 1.04f)), -b.y, .04f);
      put(d, m, dome + knit * (1 - step01(.6f, 1.f, b.y)), M_CLOTH);
      float ring = sqrtf(b.x * b.x + (b.z + .02f) * (b.z + .02f)) - 1.0f;
      float ey = fmaxf(fabsf(b.y - .04f) - .115f, 0);
      put(d, m, sqrtf(ring * ring + ey * ey) - .085f + knit * 1.2f, M_CLOTH2);
      V pp = v(.04f, 1.42f, -.12f);
      put(d, m, sph(p, pp, .235f) + (fbm(mul(p, 13)) - .5f) * .075f, M_HAIR2);
      break;
    }
    case MOSS: {
      float bump = (fbm(mul(p, 8)) - .5f) * .10f;
      float carpet = ell(p, v(0, .66f, -.04f), v(.88f, .42f, .82f));
      carpet = smin(carpet, sph(p, v(.62f, .58f, .42f), .27f), .12f);
      carpet = smin(carpet, sph(p, v(-.50f, .74f, .46f), .26f), .12f);
      carpet = smin(carpet, sph(p, v(-.86f, .28f, .04f), .22f), .12f);
      put(d, m, carpet + bump, M_MOSS);
      for (int i = 0; i < 3; i++) put(d, m, sph(p, v(.35f - i * .42f, 1.02f - i * .03f, .34f - i * .22f), .07f), M_GLOW2);
      // A sprout on top.
      put(d, m, lock(p, v(0, .95f, .0f), v(.02f, 1.25f, .02f), v(.06f, 1.45f, 0), .05f), M_LEAF);
      for (int i = -1; i <= 1; i += 2) {
        V l = rotZ(sub(p, v(.06f + i * .20f, 1.52f, .03f)), -i * .55f);
        put(d, m, ell(l, v(0, 0, 0), v(.23f, .105f, .045f)), M_LEAF);
      }
      // Mouth: a carved slot with light behind it.
      break;
    }
    case ZURI: {
      h = cap(p, .035f, v(0, .50f, .56f), -.70f);
      // Braids pulled back from the hairline into two high buns.
      float ang = atan2f(p.x, p.y - .1f);
      h += sinf(ang * 26) * .018f * step01(.2f, .6f, p.y);
      for (int i = 0; i < 3; i++) h = smin(h, sph(q, v(.60f + i * .03f, .98f, -.04f - i * .02f), .345f - i * .02f) + sinf(atan2f(q.y - .98f, q.x - .60f) * 5 + len(sub(q, v(.6f, .98f, 0))) * 26) * .022f, .05f);
      put(d, m, h, M_HAIR);
      for (int i = 0; i < 2; i++) {
        float r = 9; V last = v(.90f, .20f, .12f - i * .28f);
        for (int k = 1; k <= 6; k++) { V c = v(.97f + .03f * k * (1 - k * .10f), .20f - k * .155f, .14f - i * .30f + k * .02f); r = smin(r, ell(q, mul(add(last, c), .5f), v(.082f, .10f, .082f)), .03f); last = c; }
        put(d, m, r, M_HAIR2);
      }
      put(d, m, sph(q, v(1.14f, -.78f, .24f), .07f), M_GOLD);
      // Gaming headset with glowing ear rings.
      V b = rotX(sub(p, v(0, .02f, .02f)), 0);
      float arc = sqrtf(b.x * b.x + b.y * b.y) - 1.04f;
      put(d, m, b.y > -.05f ? sqrtf(fmaxf(fabsf(arc) - .02f, 0) * fmaxf(fabsf(arc) - .02f, 0) + fmaxf(fabsf(b.z) - .06f, 0) * fmaxf(fabsf(b.z) - .06f, 0)) - .038f : 9, M_PLASTIC);
      V c = rotZ(sub(q, v(1.02f, -.05f, .02f)), 1.5708f);
      float cup = sqrtf(c.x * c.x + c.z * c.z) - .255f;
      put(d, m, fmaxf(cup, fabsf(c.y) - .12f) - .035f, M_PLASTIC);
      put(d, m, torusY(sub(c, v(0, -.155f, 0)), .185f, .026f), M_GLOW);
      put(d, m, torusY(sub(c, v(0, .155f, 0)), .185f, .026f), M_GLOW);
      break;
    }
    case TORU: {
      put(d, m, lock(p, v(0, -.70f, .74f), v(0, -.86f, .76f), v(0, -.98f, .64f), .115f), M_HAIR);
      // Helmet: an open-faced shell with cheek guards, crest and raised visor.
      float outer = ell(p, v(0, .16f, -.06f), v(1.06f, 1.02f, 1.08f));
      float inner = ell(p, v(0, .16f, -.06f), v(.985f, .95f, 1.0f));
      float shell = smax(outer, -inner, .03f);
      float hb = box(v(p.x, p.y, 0), v(0, -.36f, 0), v(.70f, .83f, 1), .42f);
      float hole = fmaxf(hb, -p.z - .1f);
      shell = smax(shell, -hole, .04f);
      shell = smax(shell, -(p.y + .70f), .05f);
      put(d, m, shell, M_PLASTIC);
      float lip = fabsf(hb - .015f);
      put(d, m, p.z > 0 && p.y > -.70f ? sqrtf(lip * lip + (outer + .01f) * (outer + .01f)) - .050f : 9, M_METAL);
      float crest = fmaxf(fabsf(p.x) - .055f, fabsf(len(v(0, p.y - .14f, p.z + .06f)) - 1.12f) - .14f + fmaxf(0, -p.y + .55f) * .35f) - .02f;
      put(d, m, p.y > .62f ? crest : 9, M_GOLD);
      // A flat, two-pronged crest with a jewel at its root.
      V k = rotX(sub(p, v(0, .74f, .93f)), -.42f);
      float px = fabsf(k.x), arc = px * px * .62f + px * .42f, prong = fmaxf(fabsf(k.y - arc) * .72f - .115f * (1 - px / .88f), px - .86f);
      put(d, m, fmaxf(prong, fabsf(k.z) - .022f) - .014f, M_GOLD);
      put(d, m, ell(k, v(0, .02f, .05f), v(.095f, .115f, .05f)), M_GLOW);
      put(d, m, fmaxf(sqrtf(powf(len(v(0, q.y - .04f, q.z)), 2)) - .20f, fabsf(q.x - 1.04f) - .06f) - .03f, M_METAL);
      put(d, m, sph(q, v(1.13f, .04f, 0), .085f), M_GLOW);
      break;
    }
    case TARA: {
      h = cap(p, .05f, v(0, .50f, .58f), -.62f);
      for (int i = 0; i < 6; i++) {
        float t = i / 5.f;
        h = smin(h, lock(p, v(-.18f + t * .1f, .80f, .70f), v(.18f + t * .42f, .72f - t * .05f, .84f - t * .25f), v(.46f + t * .34f, .30f - t * .22f, .74f - t * .28f), .14f), .03f);
        if (i < 3) h = smin(h, lock(p, v(-.22f, .80f, .68f), v(-.46f - t * .4f, .70f, .76f - t * .3f), v(-.70f - t * .2f, .18f - t * .2f, .58f - t * .3f), .14f), .03f);
      }
      put(d, m, h, M_HAIR);
      float outer = ell(p, v(0, .05f, -.06f), v(1.24f, 1.22f, 1.20f)), inner = ell(p, v(0, .05f, -.06f), v(1.14f, 1.12f, 1.10f));
      V o = v(p.x, p.y - .02f, p.z);
      float oval = box(v(o.x, o.y, 0), v(0, -.02f, 0), v(.93f, .84f, 1), .62f) + .93f;
      float shell = smax(smax(outer, -inner, .03f), -fmaxf(oval - .93f, -p.z), .05f);
      put(d, m, shell, M_PLASTIC);
      float rim = fabsf(oval - .95f);
      put(d, m, p.z > 0 ? sqrtf(rim * rim + (outer + .01f) * (outer + .01f)) - .062f : 9, M_PLASTIC2);
      V c = rotZ(sub(q, v(1.24f, .04f, -.06f)), 1.5708f);
      put(d, m, fmaxf(sqrtf(c.x * c.x + c.z * c.z) - .25f, fabsf(c.y) - .06f) - .04f, M_METAL);
      put(d, m, fmaxf(sqrtf(c.x * c.x + c.z * c.z) - .13f, fabsf(c.y) - .13f) - .02f, M_PLASTIC2);
      put(d, m, cone(p, v(1.28f, .20f, -.04f), v(1.40f, .86f, -.10f), .035f, .020f), M_METAL);
      put(d, m, sph(p, v(1.41f, .92f, -.10f), .075f), M_GLOW);
      float stripe = fmaxf(fabsf(p.x) - .14f, fabsf(outer) - .022f);
      put(d, m, p.y > .75f ? stripe : 9, M_PLASTIC2);
      break;
    }
  }
}

// ---- helmets: full cover, with a dark interior where the eyes glow
static inline float boxy(V p, float x, float y, float z, float bx, float by, float bz, float r) { return box(p, v(x, y, z), v(bx, by, bz), r); }
static inline float slab(float a, float b) { return fmaxf(a, b); }

static void helmet(V p, float *d, int *m) {
  V q = v(fabsf(p.x), p.y, p.z);
  put(d, m, ell(p, v(0, .0f, -.06f), v(.86f, .86f, .84f)), M_VOID);
  switch (who) {
    case ONI: {
      float dome = smax(ell(p, v(0, .20f, -.08f), v(1.05f, .94f, 1.04f)), -(p.y - .20f + p.z * .06f), .04f);
      dome += fabsf(sinf(atan2f(p.x, p.z) * 9)) * -.014f;
      put(d, m, dome, M_ARMOR);
      // Layered neck guard, flaring outward.
      for (int i = 0; i < 4; i++) {
        float y = .12f - i * .235f, R = 1.02f + i * .050f + (y + .06f - p.y) * .38f;
        float ring = fabsf(sqrtf(p.x * p.x + (p.z + .08f) * (p.z + .08f)) - R) - .026f;
        float plate = slab(slab(ring, fabsf(p.y - y) - .125f), p.z - .38f + q.x * .1f) - .018f;
        put(d, m, plate, M_ARMOR);
        put(d, m, slab(slab(ring - .012f, fabsf(p.y - y + .115f) - .016f), p.z - .40f + q.x * .1f) - .012f, M_TRIM);
      }
      // The red demon mask.
      float mask = ell(p, v(0, -.28f, .12f), v(.80f, .70f, .90f));
      mask = smin(mask, cone(q, v(.10f, .12f, .97f), v(.58f, .36f, .72f), .115f, .085f), .07f);
      mask = smin(mask, sph(q, v(.42f, -.30f, .76f), .20f), .12f);
      mask = smin(mask, cone(p, v(0, .06f, .96f), v(0, -.18f, 1.10f), .08f, .125f), .08f);
      mask = smin(mask, sph(q, v(.12f, -.21f, 1.0f), .085f), .05f);
      mask = smin(mask, cone(q, v(0, -.84f, .80f), v(.34f, -.70f, .70f), .12f, .09f), .12f);
      mask = smax(mask, -ell(rotZ(sub(q, v(.33f, .05f, .90f)), .30f), v(0, 0, 0), v(.205f, .105f, .34f)), .04f);
      float grin = -.52f + q.x * q.x * .55f;
      mask = smax(mask, -slab(slab(fabsf(p.y - grin) - .125f * (1 - q.x * q.x * 3.2f), q.x - .47f), .55f - p.z), .03f);
      mask = fmaxf(mask, -(fabsf(len(v(q.x - .46f, p.y + .34f, 0)) - .30f) - .010f + step01(.62f, .50f, q.x) * .05f));
      put(d, m, smax(mask, -(p.z - .02f), .04f), M_ARMOR2);
      for (int i = 0; i < 4; i++) {
        float x = .055f + i * .105f, y = -.52f + x * x * .55f, z = .865f - x * x * .42f, big = i == 2 ? 1.75f : 1;
        put(d, m, cone(q, v(x, y + .10f, z), v(x, y + .10f - .105f * big, z + .03f), .050f, .012f), M_BONE);
        put(d, m, cone(q, v(x, y - .11f, z), v(x, y - .11f + .085f * (i == 2 ? 1.5f : 1), z + .02f), .046f, .012f), M_BONE);
      }
      put(d, m, lock(q, v(.40f, .66f, .62f), v(1.02f, 1.00f, .72f), v(.74f, 1.62f, .34f), .185f), M_TRIM);
      put(d, m, ell(p, v(0, .62f, .88f), v(.15f, .20f, .10f)), M_TRIM);
      put(d, m, sph(p, v(0, .62f, .965f), .075f), M_GLOW);
      break;
    }
    case SKULL: {
      float s = ell(p, v(0, .20f, -.08f), v(1.02f, .96f, 1.04f));
      s = smin(s, ell(p, v(0, -.30f, .22f), v(.66f, .46f, .72f)), .16f);
      s = smin(s, cone(q, v(.40f, -.22f, .78f), v(.80f, -.12f, .30f), .15f, .11f), .09f);
      s = smin(s, cone(q, v(.06f, .30f, .90f), v(.62f, .36f, .66f), .13f, .11f), .10f);
      s = smin(s, box(p, v(0, -.62f, .46f), v(.43f, .17f, .40f), .12f), .10f);
      s = smax(s, -ell(rotZ(sub(q, v(.35f, .03f, .88f)), .16f), v(0, 0, 0), v(.255f, .215f, .42f)), .05f);
      s = smax(s, -cone(q, v(.02f, -.14f, 1.0f), v(.075f, -.31f, .98f), .030f, .070f), .04f);
      s = smax(s, -ell(q, v(.62f, -.50f, .62f), v(.17f, .22f, .22f)), .06f);
      float teeth = fabsf(sinf(p.x * 24)) ;
      if (p.z > .4f && p.y < -.48f && q.x < .46f) s = fmaxf(s, -(teeth * .10f - .012f + fmaxf(0, p.y + .56f) * .5f + fmaxf(0, -.74f - p.y) * .5f) * .5f - .0f);
      if (p.z > .3f) s = fmaxf(s, -(fabsf(p.y + .63f) - .013f + fmaxf(0, q.x - .42f)));
      put(d, m, s, M_BONE);
      // Iron jaw, brow band and a row of spikes.
      float jaw = smax(box(p, v(0, -.80f, .40f), v(.50f, .155f, .46f), .14f), -box(p, v(0, -.68f, .40f), v(.40f, .13f, .70f), .08f), .03f);
      jaw = smin(jaw, cone(q, v(.50f, -.74f, .14f), v(.74f, -.30f, -.02f), .10f, .09f), .06f);
      put(d, m, jaw, M_ARMOR);
      float band = fabsf(ell(p, v(0, .20f, -.08f), v(1.05f, .99f, 1.07f))) - .018f;
      put(d, m, slab(band, fabsf(p.y - .56f + p.z * .10f) - .075f) - .012f, M_ARMOR);
      for (int i = 0; i < 7; i++) { float a = i * .5236f; put(d, m, sph(p, v(sinf(a - 1.57f) * 1.005f, .50f + (1 - cosf(a - 1.57f)) * .05f, cosf(a - 1.57f) * .97f - .05f), .045f), M_TRIM); }
      for (int i = 0; i < 5; i++) { float a = -.50f + i * .42f; V b = v(0, .18f + cosf(a) * .96f, -.08f - sinf(a) * 1.0f); put(d, m, cone(p, b, add(b, mul(v(0, cosf(a), -sinf(a)), .42f - fabsf(i - 1.5f) * .04f)), .125f, .010f), M_ARMOR); }
      put(d, m, cone(q, v(.88f, .30f, -.02f), v(1.34f, .52f, -.04f), .12f, .010f), M_ARMOR);
      break;
    }
    case TITAN: {
      float h = box(p, v(0, .14f, -.08f), v(.86f, .80f, .88f), .20f);
      h = fmaxf(h, dot(sub(q, v(.80f, .82f, 0)), norm(v(1, 1, 0))) - .02f);
      h = fmaxf(h, dot(sub(p, v(0, .86f, .74f)), norm(v(0, 1, .9f))) - .04f);
      float slit = fabsf(p.y - .06f - q.x * .22f) - .105f;
      h = smax(h, -slab(slab(slit, q.x - .70f), .50f - p.z), .02f);
      h = fmaxf(h, -(fabsf(q.x - .46f) - .012f + fmaxf(0, .36f - p.y)));
      put(d, m, h, M_ARMOR);
      // Yellow face plates and chin.
      float chin = box(rotX(sub(p, v(0, -.56f, .52f)), .28f), v(0, 0, 0), v(.50f, .30f, .36f), .08f);
      chin = fmaxf(chin, dot(sub(q, v(.40f, -.72f, 0)), norm(v(1, -.9f, 0))) - .02f);
      for (int i = 0; i < 3; i++) chin = fmaxf(chin, -slab(slab(fabsf(p.y + .47f + i * .115f) - .026f, q.x - .24f), .6f - p.z));
      put(d, m, chin, M_ARMOR2);
      put(d, m, box(rotZ(sub(q, v(.62f, -.34f, .52f)), .30f), v(0, 0, 0), v(.17f, .34f, .32f), .05f), M_ARMOR);
      float brow = box(rotZ(sub(q, v(.34f, .33f, .84f)), -.22f), v(0, 0, 0), v(.44f, .085f, .15f), .03f);
      put(d, m, brow, M_ARMOR2);
      put(d, m, box(rotX(sub(p, v(0, .66f, .62f)), .7f), v(0, 0, 0), v(.15f, .40f, .10f), .03f), M_ARMOR2);
      // Ear turbines and swept fins.
      V c = rotZ(sub(q, v(.95f, .04f, -.08f)), 1.5708f); float rad = sqrtf(c.x * c.x + c.z * c.z);
      put(d, m, slab(rad - .30f, fabsf(c.y) - .13f) - .02f, M_ARMOR);
      put(d, m, torusY(sub(c, v(0, -.155f, 0)), .19f, .035f), M_GLOW);
      V f = rotX(sub(q, v(1.00f, .60f, -.32f)), -.55f);
      put(d, m, fmaxf(box(f, v(0, .18f, 0), v(.045f, .58f, .20f), .02f), f.z * .8f + f.y * .6f - .38f), M_ARMOR2);
      break;
    }
    case DRAKE: {
      float s = ell(p, v(0, .14f, -.14f), v(.86f, .74f, 1.02f));
      s = smin(s, cone(q, v(.50f, -.06f, .40f), v(.78f, -.20f, -.10f), .24f, .20f), .16f);
      // Upper snout reaching over the opening.
      s = smin(s, cone(v(p.x * .80f, p.y, p.z), v(0, .20f, .62f), v(0, -.02f, 1.12f), .42f, .25f), .16f);
      // Hooked brow plates.
      s = smin(s, cone(q, v(.13f, .30f, 1.02f), v(.62f, .50f, .48f), .10f, .15f), .05f);
      s = smin(s, cone(q, v(.62f, .50f, .48f), v(.96f, .70f, .06f), .14f, .02f), .05f);
      s = smax(s, -sph(q, v(.11f, .10f, 1.36f), .050f), .05f);
      s = smax(s, -ell(rotZ(sub(q, v(.40f, .22f, .90f)), .42f), v(0, 0, 0), v(.20f, .115f, .30f)), .03f);
      s = smax(s, -ell(p, v(0, -.42f, .72f), v(.62f, .30f, .74f)), .05f);
      // Lower jaw.
      float j = smax(ell(p, v(0, -.50f, .20f), v(.72f, .44f, .86f)), -ell(p, v(0, -.32f, .50f), v(.56f, .36f, .80f)), .05f);
      j = smax(j, p.y + .42f - p.z * .05f, .04f);
      float scale = who == DRAKE ? (sinf(p.x * 15 + (float)((int)floorf(p.y * 7.5f) & 1) * 1.57f) * .5f + .5f) : 0;
      float sc = (fabsf(fmodf(p.y * 7.5f + 20, 1) - .5f) + scale * .4f) * .030f;
      put(d, m, s - sc * step01(.9f, .3f, p.z), M_ARMOR);
      put(d, m, j, M_ARMOR);
      for (int i = 0; i < 5; i++) {
        float t = i / 4.f, x = .10f + t * .46f, z = 1.20f - t * t * .72f;
        put(d, m, cone(q, v(x, -.12f + t * .06f, z - .02f), v(x, -.12f - (i == 0 ? .25f : .17f) + t * .05f, z + .04f), .058f, .006f), M_BONE);
        if (i) put(d, m, cone(q, v(x * .98f, -.50f, z - .28f), v(x * .98f, -.35f, z - .26f), .050f, .006f), M_BONE);
      }
      put(d, m, lock(q, v(.34f, .62f, .10f), v(.42f, 1.22f, .10f), v(1.02f, 1.72f, -.40f), .165f), M_TRIM);
      put(d, m, lock(q, v(.62f, .46f, -.16f), v(.98f, .92f, -.16f), v(1.46f, 1.02f, -.60f), .135f), M_TRIM);
      put(d, m, lock(q, v(.78f, .02f, .0f), v(1.14f, .16f, -.06f), v(1.44f, .34f, -.46f), .105f), M_TRIM);
      put(d, m, lock(q, v(.66f, -.46f, .24f), v(.98f, -.58f, .16f), v(1.22f, -.50f, -.18f), .095f), M_TRIM);
      for (int i = -1; i <= 1; i += 2) put(d, m, sph(p, v(i * .385f, .215f, .80f), .115f), M_GLOW2);
      for (int i = 0; i < 5; i++) { float a = -.55f + i * .42f; V b = v(0, .14f + cosf(a) * .90f, -.10f - sinf(a) * .96f); put(d, m, cone(p, mul(b, .84f), add(mul(b, .84f), v(0, .20f, -.24f)), .085f, .006f), M_TRIM); }
      break;
    }
    case GLADIATOR: {
      float s = ell(p, v(0, .14f, -.06f), v(1.01f, 1.00f, 1.05f));
      s = smin(s, box(p, v(0, -.46f, .10f), v(.84f, .46f, .84f), .40f), .14f);
      s = smax(s, -(p.y + .90f), .04f);
      // The T-shaped opening.
      float eyes = ell(rotZ(sub(q, v(.36f, .06f, .9f)), .12f), v(0, 0, 0), v(.30f, .155f, .50f));
      float slot = slab(q.x - .105f - fmaxf(0, -.10f - p.y) * .10f, p.y - .02f);
      s = smax(s, -fminf(eyes, slab(slot, .3f - p.z)), .035f);
      s = fminf(s, slab(cone(p, v(0, .36f, 1.0f), v(0, -.26f, 1.09f), .050f, .080f), -1));
      put(d, m, s, M_ARMOR);
      put(d, m, cone(q, v(.0f, .25f, 1.04f), v(.40f, .34f, .90f), .055f, .050f), M_TRIM);
      put(d, m, cone(q, v(.40f, .34f, .90f), v(.80f, .26f, .52f), .050f, .030f), M_TRIM);
      put(d, m, cone(q, v(.165f, -.14f, .985f), v(.26f, -.84f, .86f), .034f, .034f), M_TRIM);
      for (int i = 0; i < 3; i++) put(d, m, sph(q, v(.70f - i * .04f, -.22f - i * .24f, .62f - i * .03f), .050f), M_TRIM);
      // A tall horsehair crest.
      float ang = atan2f(p.z + .06f, p.y - .1f), R = len(v(0, p.y - .1f, p.z + .06f));
      put(d, m, slab(slab(fabsf(p.x) - .07f, fabsf(R - 1.06f) - .07f), fabsf(ang + .25f) - 1.35f) - .02f, M_TRIM);
      put(d, m, slab(slab(fabsf(p.x) - .095f + (R - 1.1f) * .03f, fabsf(R - 1.34f) - .26f - .04f * sinf(ang * 38)), fabsf(ang + .25f) - 1.30f) - .03f, M_CREST);
      break;
    }
    case WARLORD: {
      float s = smax(ell(p, v(0, .20f, -.06f), v(1.04f, 1.02f, 1.07f)), -(p.y - .14f), .03f);
      put(d, m, s, M_ARMOR);
      float shell = fabsf(ell(p, v(0, .20f, -.06f), v(1.055f, 1.035f, 1.085f))) - .022f;
      put(d, m, slab(shell, fabsf(p.y - .20f) - .085f) - .012f, M_TRIM);
      put(d, m, slab(slab(shell, fabsf(p.x) - .085f), -(p.y - .2f)) - .012f, M_TRIM);
      put(d, m, slab(slab(shell, fabsf(p.z + .06f) - .085f), -(p.y - .2f)) - .012f, M_TRIM);
      // Spectacle guard around the eyes.
      V e = rotZ(sub(q, v(.35f, .02f, .90f)), .10f); e.z += e.x * .42f;
      float ring = sqrtf(powf(sqrtf(e.x * e.x + e.y * e.y * 1.5f) - .245f, 2) + e.z * e.z) - .062f;
      put(d, m, ring, M_TRIM);
      put(d, m, cone(p, v(0, .18f, 1.02f), v(0, -.28f, 1.10f), .070f, .095f), M_TRIM);
      // Chain mail over the jaw.
      float mail = ell(p, v(0, -.22f, .02f), v(.92f - fmaxf(0, -p.y) * .22f, .74f, .94f));
      mail = smax(mail, p.y - .10f, .03f);
      mail = smax(mail, -ell(q, v(.33f, .04f, .9f), v(.30f, .20f, .5f)), .04f);
      mail += (sinf(p.x * 40) * sinf(p.y * 40)) * .008f;
      put(d, m, mail, M_ARMOR2);
      // Horns with iron collars.
      put(d, m, lock(q, v(.88f, .46f, -.06f), v(1.62f, .52f, .04f), v(1.50f, 1.46f, .12f), .27f), M_BONE);
      put(d, m, cone(q, v(.90f, .46f, -.06f), v(1.06f, .49f, -.05f), .26f, .24f), M_TRIM);
      for (int i = 0; i < 9; i++) { float a = -1.5f + i * .375f; put(d, m, sph(p, v(sinf(a) * 1.07f, .20f, cosf(a) * 1.10f - .06f), .040f), M_ARMOR); }
      break;
    }
    case NITRO: {
      float s = ell(p, v(0, .12f, -.10f), v(1.02f, 1.00f, 1.08f));
      s = smin(s, box(p, v(0, -.50f, .34f), v(.62f, .34f, .66f), .28f), .22f);
      s = smin(s, cone(p, v(0, -.56f, .80f), v(0, -.48f, 1.02f), .22f, .12f), .14f);
      float open = box(rotX(sub(p, v(0, .10f, .80f)), -.06f), v(0, 0, 0), v(.92f, .30f, .62f), .20f);
      open = fmaxf(open, dot(sub(q, v(.80f, .02f, 0)), norm(v(1, -.55f, 0))));
      s = smax(s, -open, .03f);
      for (int i = 0; i < 3; i++) if (p.z > .5f) s = fmaxf(s, -(slab(fabsf(p.y + .50f + i * .10f + q.x * .18f) - .020f, fabsf(q.x - .22f) - .10f)) * .6f);
      put(d, m, s, M_ARMOR);
      float vis = smax(ell(p, v(0, .12f, -.08f), v(.985f, .97f, 1.06f)), open - .03f, .02f);
      put(d, m, vis, M_VISOR);
      // Aero spoiler and light strips.
      V w = rotX(sub(p, v(0, .86f, -.62f)), .5f);
      put(d, m, fmaxf(box(w, v(0, .10f, -.22f), v(.46f - .25f * fmaxf(0, w.z), .035f, .36f), .03f), -9), M_ARMOR2);
      put(d, m, cone(q, v(.30f, .86f, .52f), v(.40f, 1.06f, -.40f), .050f, .035f), M_ARMOR2);
      put(d, m, cone(q, v(.66f, -.36f, .70f), v(.99f, -.06f, -.02f), .030f, .030f), M_GLOW);
      V c = rotZ(sub(q, v(1.0f, .12f, .10f)), 1.5708f); float rad = sqrtf(c.x * c.x + c.z * c.z);
      put(d, m, slab(rad - .13f, fabsf(c.y) - .05f) - .02f, M_ARMOR2);
      break;
    }
    case MAGMA: {
      float n = fbm(mul(p, 3.1f));
      float s = ell(p, v(0, .10f, -.06f), v(1.0f, .98f, 1.0f));
      s = smin(s, box(p, v(0, -.48f, .22f), v(.66f, .36f, .66f), .22f), .14f);
      s = smin(s, cone(q, v(.04f, .24f, .98f), v(.66f, .48f, .62f), .13f, .15f), .07f);
      s = smin(s, cone(q, v(.46f, -.18f, .74f), v(.78f, -.46f, .30f), .16f, .14f), .10f);
      s = smax(s, -ell(rotZ(sub(q, v(.34f, .03f, .90f)), .34f), v(0, 0, 0), v(.235f, .115f, .36f)), .03f);
      float jag = -.46f + fabsf(fmodf(p.x * 5.5f + 20, 1) - .5f) * .16f;
      s = smax(s, -slab(slab(fabsf(p.y - jag) - .060f, q.x - .44f), .4f - p.z), .03f);
      s += (n - .5f) * .12f;
      float crack = fabsf(noise(add(mul(p, 3.0f), v(3, 8, 1))) - .5f);
      s += step01(.035f, 0, crack) * .030f;
      put(d, m, s, M_ARMOR);
      for (int i = 0; i < 5; i++) {
        float t = i / 4.f - .5f;
        put(d, m, lock(p, v(t * .95f, .74f - t * t * .6f, .30f), v(t * 1.50f, 1.18f - t * t * .5f, .44f), v(t * 1.25f + .16f, 1.76f - fabsf(t) * 1.0f, .02f), .20f), M_FLAME);
        put(d, m, lock(p, v(t * 1.2f, .72f - t * t * .5f, -.22f), v(t * 1.75f, 1.12f - t * t * .5f, -.18f), v(t * 1.65f - .12f, 1.70f - fabsf(t) * .9f, -.52f), .22f), M_FLAME);
      }
      put(d, m, cone(q, v(.82f, .38f, .10f), v(1.22f, .86f, .04f), .18f, .02f), M_ARMOR);
      break;
    }
    case SENTINEL: {
      float s = box(p, v(0, .16f, -.10f), v(.88f, .84f, .88f), .52f);
      float plate = box(p, v(0, -.02f, .50f), v(.74f, .60f, .42f), .26f);
      put(d, m, smax(s, -box(p, v(0, -.02f, .84f), v(.79f, .65f, .34f), .28f), .03f), M_ARMOR);
      put(d, m, plate, M_ARMOR2);
      // One great lens, in a stepped housing.
      V e = sub(p, v(0, .08f, .92f)); float r = sqrtf(e.x * e.x + e.y * e.y);
      put(d, m, slab(r - .44f, fabsf(e.z + .06f) - .12f) - .02f, M_ARMOR);
      put(d, m, sqrtf((r - .40f) * (r - .40f) + (e.z - .06f) * (e.z - .06f)) - .055f, M_TRIM);
      put(d, m, ell(e, v(0, 0, -.02f), v(.35f, .35f, .16f)), M_VISOR);
      // Smaller sensors, jaw pistons and cables.
      for (int i = 0; i < 2; i++) { V c = v(.60f, .34f - i * .22f, .84f - i * .01f); put(d, m, sph(q, c, .085f), M_ARMOR); put(d, m, sph(q, add(c, v(.005f, 0, .05f)), .055f), M_GLOW); }
      for (int i = 0; i < 5; i++) put(d, m, box(p, v((i - 2) * .15f, -.50f, .92f), v(.045f, .105f, .05f), .03f), M_RUBBER);
      put(d, m, box(p, v(0, -.78f, .24f), v(.52f, .13f, .52f), .10f), M_ARMOR);
      for (int i = 0; i < 2; i++) put(d, m, lock(q, v(.58f, -.62f, .52f - i * .22f), v(.98f, -.78f, .42f - i * .22f), v(.94f, -.18f, .02f - i * .18f), .072f), M_RUBBER);
      V c = rotZ(sub(q, v(.96f, .12f, -.10f)), 1.5708f); float rad = sqrtf(c.x * c.x + c.z * c.z);
      put(d, m, slab(rad - .25f, fabsf(c.y) - .10f) - .03f, M_ARMOR2);
      put(d, m, box(q, v(1.04f, .56f, -.16f), v(.045f, .46f, .09f), .03f), M_ARMOR);
      put(d, m, sph(q, v(1.04f, 1.05f, -.16f), .055f), M_GLOW);
      put(d, m, slab(slab(fabsf(p.x) - .16f, fabsf(s) - .03f), .5f - p.y) - .01f, M_TRIM);
      break;
    }
    case SHARK: {
      float s = ell(p, v(0, .18f, -.12f), v(.98f, .90f, 1.04f));
      s = smin(s, cone(v(p.x * .78f, p.y, p.z), v(0, .34f, .50f), v(0, .22f, 1.18f), .48f, .17f), .20f);
      s = smin(s, ell(p, v(0, -.46f, .10f), v(.82f, .50f, .80f)), .16f);
      s = smax(s, -ell(p, v(0, -.30f, .86f), v(.64f, .40f, .62f)), .05f);
      for (int i = 0; i < 3; i++) s = smax(s, -cone(q, v(.92f - i * .02f, .0f, -.06f - i * .17f), v(.88f, -.36f, .0f - i * .17f), .022f, .022f), .02f);
      put(d, m, s, M_ARMOR);
      for (int side = -1; side <= 1; side += 2) put(d, m, sph(p, v(side * .60f, .36f, .66f), .125f), M_GLOW2);
      for (int row = 0; row < 2; row++) for (int i = 0; i < 6; i++) {
        float a = (i + .5f) * .235f, x = sinf(a) * (.56f - row * .06f), z = .44f + cosf(a) * (.60f - row * .07f);
        put(d, m, cone(q, v(x, -.035f - a * .04f, z), v(x, -.24f + row * .05f - a * .03f, z - .03f), .066f, .004f), M_BONE);
        put(d, m, cone(q, v(x, -.66f + a * .07f, z - .06f), v(x, -.46f - row * .04f + a * .05f, z - .08f), .062f, .004f), M_BONE);
      }
      V f = sub(p, v(0, .92f, -.20f));
      put(d, m, smax(fmaxf(fabsf(f.x) - .075f + fmaxf(0, f.y) * .08f, dot(v(0, f.y, f.z), norm(v(0, .62f, 1))) - .34f), fmaxf(dot(v(0, f.y, f.z), norm(v(0, .40f, -1))) - .30f, -f.y - .2f), .05f), M_ARMOR);
      put(d, m, lock(q, v(.90f, -.10f, -.30f), v(1.30f, -.20f, -.42f), v(1.46f, -.52f, -.70f), .17f), M_ARMOR);
      break;
    }
    case KNIGHT: {
      float s = ell(p, v(0, .18f, -.08f), v(1.0f, .98f, 1.05f));
      s = smin(s, box(p, v(0, -.46f, .0f), v(.80f, .44f, .84f), .42f), .12f);
      float sight = slab(slab(fabsf(p.y - .10f - q.x * .12f) - .085f, q.x - .62f), .3f - p.z);
      s = smax(s, -sight, .02f);
      put(d, m, s, M_ARMOR);
      // A pointed visor with a narrow sight and breathing slots.
      float ridge = q.x * .30f;
      V k = v(p.x, p.y, p.z + ridge);
      float vis = ell(k, v(0, -.14f, .18f), v(1.06f, .74f, 1.10f));
      vis = smax(vis, -(p.z - .16f + p.y * .15f), .03f);
      vis = smax(vis, -slab(slab(fabsf(p.y - .10f - q.x * .12f) - .066f, q.x - .60f), .05f - q.x), .015f);
      vis = smax(vis, -ell(p, v(0, .05f, .0f), v(.90f, .80f, .90f)), .02f);
      for (int i = 0; i < 4; i++) vis = fmaxf(vis, -slab(slab(q.x - .085f - i * .105f - .020f, .085f + i * .105f - .020f - q.x), fabsf(p.y + .36f) - .13f + i * .012f));
      put(d, m, vis, M_ARMOR2);
      float edge = fabsf(p.y - .31f - q.x * .12f);
      put(d, m, p.z > .2f && q.x < .80f ? sqrtf(edge * edge + powf(ell(k, v(0, -.14f, .18f), v(1.06f, .74f, 1.10f)), 2)) - .036f : 9, M_TRIM);
      float front = fabsf(p.x);
      put(d, m, p.z > .6f && p.y < .30f && p.y > -.72f && fabsf(p.y - .1f) > .07f ? sqrtf(front * front + vis * vis) - .030f : 9, M_TRIM);
      V c = rotZ(sub(q, v(1.0f, .12f, .02f)), 1.5708f);
      put(d, m, slab(sqrtf(c.x * c.x + c.z * c.z) - .15f, fabsf(c.y) - .06f) - .02f, M_TRIM);
      // Twin swept wings and a long plume.
      for (int i = 0; i < 3; i++) put(d, m, lock(q, v(.96f, .26f + i * .10f, -.06f), v(1.34f - i * .04f, .56f + i * .20f, -.16f), v(1.24f - i * .12f, 1.06f + i * .28f, -.50f), .105f), M_TRIM);
      put(d, m, lock(p, v(0, 1.08f, .10f), v(0, 1.72f, -.06f), v(0, 1.24f, -1.02f), .26f), M_CREST);
      put(d, m, lock(p, v(.04f, 1.02f, -.1f), v(.02f, 1.40f, -.40f), v(0, .70f, -1.28f), .22f), M_CREST);
      break;
    }
  }
}

static void robot(V p, float *d, int *m) {
  V q = v(fabsf(p.x), p.y, p.z);
  float shell = box(p, v(0, .05f, -.06f), v(.96f, .86f, .86f), .48f);
  shell = smin(shell, box(p, v(0, -.62f, .05f), v(.56f, .24f, .58f), .18f), .12f);
  float panel = box(p, v(0, .03f, .72f), v(.77f, .53f, .30f), .24f);
  float body = smax(shell, -box(p, v(0, .03f, .86f), v(.80f, .56f, .30f), .26f), .05f);
  // Panel seams.
  body = fmaxf(body, -(fabsf(q.x - .30f) - .010f + fmaxf(0, .62f - p.y) * 2));
  body = fmaxf(body, -(fabsf(p.y + .66f) - .010f + fmaxf(0, q.x - .70f)));
  put(d, m, body, M_PLASTIC);
  put(d, m, panel, M_SCREEN);
  float rim = fabsf(box(v(p.x, p.y, 0), v(0, .03f, 0), v(.80f, .56f, 1), .26f));
  put(d, m, p.z > .3f ? sqrtf(rim * rim + powf(p.z - .745f + (p.x * p.x + p.y * p.y) * .10f, 2)) - .035f : 9, M_METAL);
  V c = rotZ(sub(q, v(.98f, .04f, -.06f)), 1.5708f);
  float rad = sqrtf(c.x * c.x + c.z * c.z);
  put(d, m, fmaxf(rad - .27f, fabsf(c.y) - .08f) - .035f, M_PLASTIC2);
  put(d, m, fmaxf(rad - .17f, fabsf(c.y) - .15f) - .02f, M_METAL);
  put(d, m, torusY(sub(c, v(0, -.17f, 0)), .10f, .022f), M_GLOW);
  put(d, m, torusY(sub(c, v(0, .17f, 0)), .10f, .022f), M_GLOW);
  put(d, m, fmaxf(sqrtf(p.x * p.x + p.z * p.z) - .16f, fabsf(p.y - .92f) - .05f) - .02f, M_METAL);
  put(d, m, cone(p, v(0, .95f, 0), v(0, 1.30f, 0), .036f, .026f), M_METAL);
  put(d, m, sph(p, v(0, 1.38f, 0), .10f), M_GLOW2);
  for (int i = -1; i <= 1; i++) put(d, m, box(p, v(i * .17f, -.70f, .60f), v(.058f, .030f, .06f), .02f), M_RUBBER);
}

// ---- body
typedef struct { V hipL, hipR, kneeL, kneeR, footL, footR, shL, shR, elL, elR, haL, haR; float lean, twist, toeL, toeR, squash, top, hip; } Pose;
static Pose P;
static int hasBody, hasHead, hero;
static float bodyDy;

static void poseFor(int k) {
  Pose a = { v(-.22f,-1.40f,0), v(.22f,-1.40f,0), v(-.27f,-1.50f,.10f), v(.27f,-1.50f,.10f), v(-.31f,-1.60f,.03f), v(.31f,-1.60f,.03f),
    v(-.58f,-.97f,0), v(.58f,-.97f,0), v(-.86f,-1.10f,.02f), v(.86f,-1.10f,.02f), v(-.98f,-1.27f,.22f), v(.98f,-1.27f,.22f), 0, 0, 0, 0, 0, -1.02f, -1.34f };
  P = a;
  if (k >= 1 && k <= 8) { // run, facing +X
    float t = (k - 1) / 8.f * 6.2832f;
    P.twist = .85f; P.lean = -.10f;
    for (int s = 0; s < 2; s++) {
      float ph = t + s * 3.1416f, sw = sinf(ph), up = fmaxf(0, cosf(ph));
      V hip = v(s ? .03f : -.03f, -1.38f, s ? -.17f : .17f), foot = v(hip.x + sw * .42f, -1.60f + up * .20f, hip.z);
      V knee = v(hip.x + sw * .24f + .10f, -1.48f + up * .10f, hip.z);
      V sh = v(s ? .04f : -.04f, -.98f, s ? -.46f : .46f), el = v(sh.x - sw * .26f - .04f, -1.16f, sh.z * 1.32f), ha = v(sh.x - sw * .52f + .10f, -1.14f + fabsf(sw) * .10f, sh.z * 1.36f);
      if (s) { P.hipR = hip; P.kneeR = knee; P.footR = foot; P.toeR = up * -.5f; P.shR = sh; P.elR = el; P.haR = ha; }
      else { P.hipL = hip; P.kneeL = knee; P.footL = foot; P.toeL = up * -.5f; P.shL = sh; P.elL = el; P.haL = ha; }
    }
  }
  if (k == 9) { P.elL = v(-.92f,-.92f,.05f); P.elR = v(.92f,-.92f,.05f); P.haL = v(-1.20f,-.70f,.12f); P.haR = v(1.20f,-.70f,.12f); P.kneeL = v(-.34f,-1.46f,.18f); P.footL = v(-.30f,-1.58f,-.10f); P.kneeR = v(.30f,-1.44f,.22f); P.footR = v(.36f,-1.56f,.08f); P.toeL = -.5f; P.toeR = -.3f; }
  if (k == 10) { P.elL = v(-.94f,-1.02f,.04f); P.elR = v(.94f,-1.02f,.04f); P.haL = v(-1.22f,-.92f,.10f); P.haR = v(1.22f,-.92f,.10f); P.footL = v(-.36f,-1.64f,.02f); P.footR = v(.36f,-1.62f,.02f); P.toeL = -.25f; P.toeR = -.2f; }
  if (k == 11) { P.elL = v(-.96f,-.86f,.10f); P.elR = v(.96f,-.86f,.10f); P.haL = v(-1.14f,-.42f,.24f); P.haR = v(1.14f,-.42f,.24f); P.footL.x = -.38f; P.footR.x = .38f; }
  if (k == 12 || k == 13) { float u = k == 12 ? .06f : -.08f; P.elL = v(-.98f,-.76f,0); P.elR = v(.98f,-.76f,0); P.haL = v(-1.22f,-.20f + u,.06f); P.haR = v(1.22f,-.20f - u,.06f); P.footL.x = -.36f; P.footR.x = .36f; }
  if (k == 14) { P.elL = v(-.74f,-1.16f,.04f); P.elR = v(.74f,-1.16f,.04f); P.haL = v(-.72f,-1.38f,.16f); P.haR = v(.72f,-1.38f,.16f); P.footL = v(-.24f,-1.60f,.04f); P.footR = v(.24f,-1.60f,.04f); }
  if (k == 15) { // dash, diving toward +X
    P.twist = .75f; P.shL = v(0,-.98f,.46f); P.shR = v(.04f,-.98f,-.46f);
    P.elL = v(.40f,-1.00f,.62f); P.haL = v(.82f,-1.02f,.62f); P.elR = v(.42f,-.98f,-.60f); P.haR = v(.84f,-1.0f,-.60f);
    P.hipL = v(-.10f,-1.36f,.17f); P.hipR = v(-.06f,-1.36f,-.17f); P.kneeL = v(-.36f,-1.46f,.18f); P.footL = v(-.72f,-1.52f,.18f); P.kneeR = v(.06f,-1.50f,-.17f); P.footR = v(-.28f,-1.60f,-.17f); P.toeL = -1.0f; P.toeR = -.4f;
  }
  if (k == 16) { // smash wind-up
    P.elL = v(-.90f,-.98f,.16f); P.haL = v(-1.10f,-.80f,.42f); P.elR = v(.98f,-.72f,-.12f); P.haR = v(1.16f,-.22f,-.10f); P.kneeL = v(-.32f,-1.44f,.20f); P.footL = v(-.24f,-1.56f,-.14f); P.kneeR = v(.30f,-1.46f,.20f); P.footR = v(.42f,-1.58f,.06f); P.toeL = -.6f; P.toeR = -.3f;
  }
  if (k == 20) { // hero stance, with fuller proportions for the menu
    Pose h = { v(-.24f,-2.06f,0), v(.24f,-2.06f,0), v(-.36f,-2.50f,.14f), v(.38f,-2.50f,.08f), v(-.46f,-2.98f,.02f), v(.50f,-2.98f,-.04f),
      v(-.66f,-1.24f,0), v(.66f,-1.24f,0), v(-1.04f,-1.62f,-.08f), v(1.04f,-1.60f,-.08f), v(-.76f,-1.98f,.26f), v(1.00f,-2.04f,.34f), 0, 0, 0, 0, 0, -1.22f, -2.02f };
    P = h;
  }
}

static float shoe(V p, V f, V knee, float toe, float turn, int *mat) {
  V q = rotX(rotY(sub(p, f), -turn), -toe);
  float up = ell(q, v(0, -.02f, .10f), v(.172f, .150f, .285f));
  up = smin(up, cone(q, v(0, .02f, -.06f), v(0, .12f, -.06f), .135f, .125f), .08f);
  up = smax(up, -(q.y + .045f), .02f);
  // A shaped midsole that follows the foot.
  V so = q; so.y = (so.y + .062f) * 2.2f;
  float sole = fmaxf(ell(so, v(0, 0, .09f), v(.178f, .20f, .292f)), fabsf(q.y + .062f) - .030f) * .7f - .008f;
  *mat = sole < up ? M_SOLE : (q.y > .10f) ? M_SLEEVE : fabsf(q.x) > .07f && fabsf(q.z - .06f - q.y * .5f) < .030f ? M_JERSEY : fabsf(q.x) < .055f && q.z > .02f && q.y > .05f && sinf(q.z * 90) > .2f ? M_JERSEY : M_SHOE;
  return fminf(up, sole);
}

static void body(V p, float *d, int *m) {
  float bound = box(p, v(0, hero ? -2.1f : -1.1f, 0), hero ? v(1.5f, 1.2f, .9f) : v(1.5f, 1.1f, 1.0f), .1f);
  if (bound > .3f) { if (bound < *d) *d = bound; return; }
  V r = rotY(p, -P.twist);
  float top = P.top, hip = P.hip, w = hero ? .60f : .56f, mid = (top + hip) * .5f, half = (top - hip) * .5f;
  float torso = cone(r, v(0, top - .10f, 0), v(0, hip + .08f, .01f), w * .70f, w * .62f);
  V t = r; t.z *= 1.35f;
  torso = cone(t, v(-.20f, top - .12f, 0), v(.20f, top - .12f, 0), hero ? .36f : .30f, hero ? .36f : .30f) ;
  torso = smin(torso, ell(r, v(0, mid, .02f), v(w * .86f, half + .20f, .40f)), .16f);
  int jm = M_JERSEY;
  float yy = r.y - mid;
  // A dark yoke with a bright chevron edge, and dark side panels.
  float ch = r.y - (top - .10f - half * .55f) - fabsf(r.x) * .62f;
  if (ch > .05f) jm = M_SLEEVE; else if (ch > -.03f * (hero ? 1.3f : 1)) jm = M_JERSEY2;
  else if (fabsf(r.x) > w * .74f - yy * .10f) jm = M_SLEEVE;
  for (int s = 0; s < 2; s++) {
    V sh = s ? P.shR : P.shL, sl = mixv(sh, s ? P.elR : P.elL, hero ? .55f : .62f);
    float arm = cone(p, sh, sl, hero ? .215f : .185f, hero ? .195f : .160f);
    if (arm < torso) jm = M_JERSEY;
    torso = smin(torso, arm, hero ? .16f : .10f);
  }
  put(d, m, torso, jm);
  put(d, m, torusY(sub(r, v(0, top + .13f, 0)), hero ? .27f : .30f, .055f), M_JERSEY2);
  if (hero) put(d, m, cone(p, v(0, -1.3f, -.06f), v(0, -.7f, -.06f), .25f, .27f), who == MOSS ? M_STONE : who == BOLT ? M_METAL : M_SKIN);
  float shorts = ell(r, v(0, hip - .03f, 0), v(w * .82f, hero ? .24f : .17f, .38f));
  for (int s = 0; s < 2; s++) {
    V hp = s ? P.hipR : P.hipL, kn = s ? P.kneeR : P.kneeL, ft = s ? P.footR : P.footL;
    V cuff = mixv(hp, kn, hero ? .62f : .75f);
    shorts = smin(shorts, cone(p, hp, cuff, hero ? .27f : .20f, hero ? .25f : .19f), .06f);
    put(d, m, cone(p, kn, add(ft, v(0, .10f, 0)), hero ? .155f : .12f, hero ? .12f : .105f), M_SLEEVE);
    if (hero) put(d, m, cone(p, cuff, kn, .19f, .155f), M_SLEEVE);
    int sm; float sd = shoe(hero ? add(mul(sub(p, ft), .80f), ft) : p, ft, kn, s ? P.toeR : P.toeL, P.twist * 1.65f + (P.twist == 0 ? (s ? .38f : -.38f) : 0), &sm);
    put(d, m, hero ? sd / .80f : sd, sm);
    V sh = s ? P.shR : P.shL, el = s ? P.elR : P.elL, ha = s ? P.haR : P.haL;
    V sleeve = mixv(sh, el, hero ? .55f : .62f);
    put(d, m, cone(p, mixv(sh, el, hero ? .60f : .66f), mixv(sh, el, hero ? .63f : .69f), hero ? .200f : .166f, hero ? .198f : .164f), M_JERSEY2);
    put(d, m, cone(p, sleeve, el, hero ? .155f : .125f, hero ? .14f : .115f), M_SLEEVE);
    V dir = norm(sub(ha, el));
    put(d, m, cone(p, el, sub(ha, mul(dir, .06f)), hero ? .14f : .115f, hero ? .115f : .10f), M_SLEEVE);
    // Glove: palm, curled fingers and thumb.
    float k = hero ? 1.12f : 1.0f;
    V g = sub(p, add(ha, mul(dir, .04f)));
    float palm = len(g) - .135f * k;
    V sideV = norm(cross(dir, v(0, 0, 1)));
    for (int f = -1; f <= 1; f++) palm = smin(palm, len(sub(g, add(mul(dir, .085f * k), add(mul(sideV, f * .062f * k), v(0, 0, .045f))))) - .066f * k, .025f);
    palm = smin(palm, len(sub(g, add(mul(sideV, (s ? -1 : 1) * .115f * k), v(0, 0, .07f)))) - .058f * k, .03f);
    put(d, m, palm, M_SHOE);
    put(d, m, cone(p, sub(ha, mul(dir, .10f)), sub(ha, mul(dir, .05f)), .128f * k, .134f * k), M_JERSEY2);
  }
  put(d, m, shorts, M_RUBBER);
}

static float headYaw, headPitch;
static inline V toHead(V p) { V q = rotX(rotY(sub(p, v(0, L.offY, 0)), -headYaw), headPitch); return mul(q, L.scale); }
static float map(V p, int *m) {
  float d = 9; int id = 0;
  if (hasHead) {
    V q = toHead(p);
    float far = len(v(q.x, q.y - .15f, q.z)) - (who >= ONI ? 2.0f : 1.75f);
    if (far > .4f) d = far / L.scale;
    else { if (who >= ONI) helmet(q, &d, &id); else if (who == BOLT) robot(q, &d, &id); else { face(q, &d, &id); gear(q, &d, &id); } d /= L.scale; }
  }
  if (hasBody) body(p, &d, &id);
  *m = id;
  return d;
}
static inline float dist(V p) { int m; return map(p, &m); }

// ---- shading
static V kitMain, kitDark, kitTrim;
static V q_sole(V p) { (void)p; return v(.80f, .82f, .84f); }
static V sky(V d) { // studio: big key softbox, cool fill, two rim strips
  V c = mixv(v(.10f, .11f, .14f), v(.46f, .52f, .62f), step01(-.6f, 1, d.y));
  float key = step01(.80f, .93f, dot(d, norm(v(-.55f, .72f, .62f))));
  c = add(c, mul(v(1.0f, .95f, .86f), key * 5.5f));
  float strip = step01(.90f, .97f, dot(norm(v(d.x, d.y * .35f, d.z)), norm(v(.96f, .08f, .10f))));
  c = add(c, mul(v(.62f, .80f, 1.0f), strip * 3.2f));
  float low = step01(.86f, .97f, dot(d, norm(v(.35f, -.15f, .95f))));
  return add(c, mul(v(.9f, .85f, .8f), low * .35f));
}
static float ggx(V n, V vv, V l, float rough) {
  V h = norm(add(vv, l));
  float a = rough * rough, a2 = a * a, nh = fmaxf(dot(n, h), 0), nl = fmaxf(dot(n, l), 0), nv = fmaxf(dot(n, vv), .05f);
  float dd = nh * nh * (a2 - 1) + 1, k = a * .5f + .02f;
  return a2 / (3.1416f * dd * dd + 1e-6f) / ((nl * (1 - k) + k) * (nv * (1 - k) + k)) * .25f * nl;
}
static float shadow(V o, V l, float k) {
  float r = 1, t = .03f;
  for (int i = 0; i < 34 && t < 3.6f; i++) { float h = dist(add(o, mul(l, t))); if (h < .0012f) return 0; r = fminf(r, k * h / t); t += clampf(h, .02f, .22f); }
  return r * r * (3 - 2 * r);
}
static V normalAt(V p, float e) {
  V a = v(1, -1, -1), b = v(-1, -1, 1), c = v(-1, 1, -1), d = v(1, 1, 1);
  return norm(add(add(mul(a, dist(add(p, mul(a, e)))), mul(b, dist(add(p, mul(b, e))))), add(mul(c, dist(add(p, mul(c, e)))), mul(d, dist(add(p, mul(d, e)))))));
}

// Expressive eye lights, shared by every helmet. Returns brightness.
static float eyeLight(float px, float py, float ex, float ey, float w, float hh, float slant) {
  float lit = 0;
  for (int s = -1; s <= 1; s += 2) {
    float x = (px - s * ex - gazeX * .10f) / w, y = (py - ey - gazeY * .12f) / hh, dd, k = s * x;
    float an = slant;
    if (mood == FOCUS) an += .55f; else if (mood == SAD) an = -.60f; else if (mood == SHOCK) an *= .3f;
    float open = mood == BLINK ? .12f : mood == FOCUS ? .78f : mood == SAD ? .55f : mood == SHOCK ? 1.35f : mood == AIR ? 1.15f : 1;
    if (mood == HAPPY) dd = fmaxf(fabsf(sqrtf(x * x + (y + .45f) * (y + .45f)) - .95f) - .30f, -(y + .05f));
    else dd = fmaxf(sqrtf(x * x + y * y / (open * open)) - 1, (y - open * .35f - k * an) * .9f);
    lit += step01(.10f, -.10f, dd) + .26f * expf(-fmaxf(dd, 0) * 2.6f);
  }
  return lit;
}

static V shade(V p, V rd, int m) {
  V h = toHead(p), n = normalAt(p, m == M_EYE ? .0015f : .0022f), vw = mul(rd, -1);
  V alb = v(.5f, .5f, .5f), glow = v(0, 0, 0);
  float rough = .5f, metal = 0, coat = 0, sss = 0, spec = .04f;
  float bumpAmt = 0; V bs = v(1, 1, 1);
  switch (m) {
    case M_SKIN: case M_LID: {
      alb = L.skin; rough = .52f; sss = 1;
      float ax = fabsf(h.x);
      float blush = expf(-((ax - .50f) * (ax - .50f) * 11 + (h.y + .20f) * (h.y + .20f) * 13)) * (h.z > 0);
      float nose = expf(-(h.x * h.x * 34 + (h.y + .22f) * (h.y + .22f) * 24)) * (h.z > .7f);
      V red = mulv(L.skin, v(1.12f, .60f, .55f));
      alb = mixv(alb, red, clampf(blush * .55f + nose * .38f + (ax > .88f ? .35f : 0), 0, .7f));
      float el = len(v(ax - L.eyeX, h.y - .02f, h.z - EZ)) - L.eyeR;
      if (el < .034f && h.z > .5f && h.y > .02f) alb = mixv(alb, mulv(L.skin, L.lash > .8f ? v(.74f, .42f, .46f) : v(.86f, .70f, .66f)), .42f);
      alb = mul(alb, .95f + noise(mul(h, 26)) * .10f);
      if (who == EMBER && h.z > .4f) for (int i = 0; i < 22; i++) {
        float fx = (hash3(i, 1, 9) - .5f) * 1.16f, fy = -.12f - hash3(i, 2, 9) * .17f + fabsf(fx) * .06f, fr = .010f + hash3(i, 3, 9) * .009f;
        float dd = sqrtf((h.x - fx) * (h.x - fx) + (h.y - fy) * (h.y - fy));
        alb = mixv(alb, hex(0xb4683c), step01(fr, fr * .45f, dd) * .62f);
      }
      if (who == MILO && h.y < -.36f) alb = mixv(alb, mulv(L.skin, v(.50f, .50f, .56f)), .34f * step01(-.36f, -.62f, h.y));
      if ((who == MILO) && ax > .62f && h.y > .0f && h.z < .5f) alb = mixv(alb, L.hair, .70f * step01(.0f, .35f, h.y));
      if (who == TORU && h.y < -.40f) alb = mixv(alb, mulv(L.skin, v(.60f, .58f, .60f)), .22f);
      bumpAmt = .022f; bs = v(34, 34, 34);
      break;
    }
    case M_EYE: {
      float side = h.x > 0 ? 1 : -1;
      V e = norm(sub(h, v(side * L.eyeX, .02f, EZ)));
      V g = norm(v(sinf(gazeX) * .55f - side * .045f, sinf(gazeY), cosf(gazeX * .55f) * cosf(gazeY)));
      float a = acosf(clampf(dot(e, g), -1, 1)), R = .60f * irisSize;
      V up = norm(sub(v(0, 1, 0), mul(g, g.y))), rt = cross(up, g);
      float ang = atan2f(dot(e, up), dot(e, rt));
      alb = mixv(v(.90f, .90f, .91f), v(.72f, .58f, .56f), step01(.75f, 1.35f, a) * .6f);
      if (who == MOSS) { alb = hex(0x1a1511); }
      if (a < R) {
        float t = a / R, fib = .80f + .34f * noise(v(cosf(ang) * 9, sinf(ang) * 9, t * 2.2f));
        float lowLight = .55f + .85f * step01(.5f, -.9f, sinf(ang)) * t;
        V c = mul(L.iris, fib * (.75f + lowLight * .95f));
        c = mixv(c, mul(L.iris, .16f), step01(.80f, 1.0f, t));
        c = mixv(c, v(.004f, .004f, .006f), 1 - step01(.40f, .47f, t * irisSize + (1 - irisSize) * .22f));
        alb = c;
        if (who == MOSS) glow = mul(L.iris, (1 - t * .55f) * 2.0f);
        else glow = mul(c, .20f);
      }
      alb = mixv(alb, mul(alb, .45f), step01(.02f, .16f, dot(e, up)) * step01(-.2f, .9f, e.y + .42f - upper) * .85f);
      rough = .08f; coat = 1; spec = .05f;
      break;
    }
    case M_LIP: alb = mixv(L.lip, L.skin, .12f); rough = .30f; sss = .7f; spec = .055f; break;
    case M_MOUTH: alb = hex(0x4a1216); rough = .5f; break;
    case M_TEETH: alb = v(.86f, .85f, .80f); rough = .18f; coat = .5f; break;
    case M_TONGUE: alb = hex(0xd2606a); rough = .3f; sss = .6f; break;
    case M_BROW: alb = L.brow; rough = .6f; bumpAmt = .25f; bs = v(60, 16, 16); break;
    case M_HAIR: case M_HAIR2: {
      V c = L.hair;
      V hr = rotZ(rotY(h, .6f), .22f);
      float st = noise(v(hr.x * 30, hr.y * 3, hr.z * 30));
      if (who == EMBER) c = mixv(hex(0xb02206), hex(0xffb02a), step01(.55f, 1.55f, h.y + (st - .5f) * .25f));
      else if (who == ZURI) c = m == M_HAIR2 ? mixv(L.hair, L.hair2, step01(.2f, -.6f, h.y)) : mixv(L.hair, L.hair2, step01(1.0f, 1.35f, h.y) * .55f);
      else if (who == BODO) c = m == M_HAIR2 ? hex(0xf4f8fb) : mixv(hex(0xb7c6d1), hex(0xf4f9fc), step01(-.5f, -1.1f, h.y) * .6f + st * .4f);
      else c = mixv(L.hair, L.hair2, st * .55f + step01(.7f, 1.35f, h.y) * .45f);
      alb = mul(c, .72f + st * .5f); rough = .48f; spec = .035f;
      bumpAmt = who == BODO && m == M_HAIR2 ? .5f : .55f; bs = v(34, 2.5f, 34);
      break;
    }
    case M_CLOTH: alb = who == BODO ? hex(0x1e4f7c) : hex(0xf1efe8); rough = .9f; bumpAmt = .16f; bs = v(60, 60, 60); break;
    case M_CLOTH2: alb = who == BODO ? hex(0x2f7fb8) : hex(0xd8402c); rough = .9f; bumpAmt = .16f; bs = v(60, 60, 60); break;
    case M_PLASTIC:
      alb = who == TORU ? hex(0x127a74) : who == ZURI ? hex(0x24202e) : who == BOLT ? hex(0xe9eef3) : hex(0xf0f1f2);
      rough = .26f; coat = .8f;
      if (who == TORU && fabsf(h.x) > .20f && fabsf(h.x) < .27f && h.y > .5f) alb = hex(0xe9b23a);
      if (who == BOLT && h.y < -.56f) alb = hex(0x55677a);
      if (who == BOLT && fabsf(h.x) < .30f && h.y > .60f) alb = hex(0x2d8fe0);
      break;
    case M_PLASTIC2: alb = who == BOLT ? hex(0x2d8fe0) : hex(0xf0701e); rough = .28f; coat = .7f; break;
    case M_METAL: alb = hex(0xaab4c0); rough = .26f; metal = 1; break;
    case M_GOLD: alb = hex(0xf0b340); rough = .22f; metal = 1; break;
    case M_GLOW: alb = v(.1f, .1f, .1f); glow = mul(who == ZURI ? hex(0xff4fd0) : who == ONI ? hex(0xffb020) : who == TITAN ? hex(0xff7a1a) : who == NITRO ? hex(0xff3fa8) : who == SENTINEL ? hex(0xff3030) : who == TORU ? hex(0x4ff0d8) : who == TARA ? hex(0xff8a2a) : hex(0x35e4ff), 2.6f); break;
    case M_GLOW2: if (who == DRAKE) {
        float lit = eyeLight(h.x, h.y, .385f, .215f, .115f, .080f, .40f), slit = step01(.010f, .030f, fabsf(fabsf(h.x - gazeX * .10f) - .385f));
        alb = v(.02f, .01f, .01f); rough = .1f; glow = mul(L.iris, lit * 2.6f * (mood == HAPPY || mood == BLINK ? 1 : .15f + .85f * slit)); break; }
      if (who == SHARK) { // a living, black eye
        V e = sub(h, v((h.x > 0 ? 1 : -1) * .60f, .36f, .66f));
        float lit = eyeLight(h.x, h.y, .63f, .37f, .060f, .060f, .4f);
        (void)e; alb = v(.012f, .012f, .016f); rough = .06f; coat = 1; glow = mul(hex(0x8fe6ff), lit * 2.2f); break; }
      alb = v(.1f, .1f, .1f); glow = mul(hex(0xffc43a), who == MOSS ? 1.1f : 2.6f); break;
    case M_STONE: {
      float a = fbm(mul(h, 5)), b = noise(mul(h, 22));
      alb = mixv(hex(0x6c746e), hex(0xb0b5a6), a); alb = mul(alb, .82f + b * .34f); rough = .88f;
      float crack = fabsf(noise(add(mul(h, 2.6f), v(4, 1, 7))) - .5f);
      alb = mul(alb, mixv(v(.30f, .28f, .26f), v(1, 1, 1), step01(0, .030f, crack)).x);
      if (h.z > .3f && fabsf(h.x) < mouthW + .10f) {
        float yy = h.y - mouthLine(clampf(h.x, -mouthW, mouthW)), o = mouthOpen(clampf(h.x, -mouthW, mouthW)) + .020f * step01(1.15f, .8f, fabsf(h.x) / mouthW);
        if (fabsf(yy) < o && open_ == 0) alb = hex(0x17130f);
      }
      alb = mixv(alb, hex(0x6f8f3d), step01(.52f, .68f, fbm(add(mul(h, 2.4f), v(9, 2, 3))) + n.y * .12f) * .75f);
      bumpAmt = .55f; bs = v(17, 17, 17);
      break;
    }
    case M_MOSS: alb = mixv(hex(0x3f6a1f), hex(0x9cc244), fbm(mul(h, 9))); rough = .95f; bumpAmt = .9f; bs = v(30, 30, 30); sss = .2f; break;
    case M_ARMOR: switch (who) {
        case ONI: alb = hex(0x17181d); rough = .22f; coat = .9f; break;
        case SKULL: alb = hex(0x5d626b); rough = .42f; metal = 1; break;
        case TITAN: alb = mul(hex(0x59636f), .85f + noise(mul(h, 7)) * .3f); rough = .36f; metal = .85f; break;
        case DRAKE: alb = mixv(hex(0x23232b), hex(0x8c1420), step01(.10f, .75f, h.y + (noise(mul(h, 6)) - .5f) * .35f) * .9f); rough = .34f; coat = .35f; break;
        case GLADIATOR: alb = mixv(hex(0xb8772e), hex(0x7d4d1e), fbm(mul(h, 4)) * .8f); rough = .30f; metal = 1; break;
        case WARLORD: alb = mul(hex(0x858d98), .70f + fbm(mul(h, 6)) * .55f); rough = .40f; metal = 1; break;
        case NITRO: { alb = hex(0x15161c); rough = .16f; coat = 1;
          float st = h.y - .50f - fabsf(h.x) * .55f; if (st > .10f && st < .24f) alb = hex(0xff2f9a); else if (st > .28f && st < .33f) alb = hex(0xf5f5f7);
          if (h.y < -.36f && fabsf(h.x) > .40f && fabsf(h.x) + h.y * .5f < .42f) alb = hex(0xff2f9a); break; }
        case MAGMA: { alb = mul(hex(0x2b2422), .7f + fbm(mul(h, 7)) * .8f); rough = .85f; bumpAmt = .6f; bs = v(15, 15, 15);
          float ck = fabsf(noise(add(mul(h, 3.0f), v(3, 8, 1))) - .5f), fl = step01(.048f, .006f, ck);
          glow = mul(mixv(hex(0xff3a08), hex(0xffd24a), fl * fl), fl * 2.2f); break; }
        case SENTINEL: alb = hex(0xe6eaee); rough = .24f; coat = .8f; break;
        case SHARK: alb = mixv(hex(0xe8eef2), hex(0x3d6f8e), step01(-.30f, -.02f, h.y - fabsf(h.x) * .10f)); rough = .30f; coat = .5f; bumpAmt = .08f; bs = v(50, 50, 50);
          if (h.z > .2f && h.y < .02f && h.y > -.75f && len(v(h.x / .62f, (h.y + .30f) / .38f, 0)) < 1.02f) alb = hex(0x8c2c38); break;
        case KNIGHT: alb = mul(hex(0x3f4654), .8f + fbm(mul(h, 5)) * .4f); rough = .30f; metal = 1; break;
      } break;
    case M_ARMOR2: switch (who) {
        case ONI: alb = mul(hex(0xb3141c), .85f + noise(mul(h, 9)) * .25f); rough = .24f; coat = .8f; break;
        case TITAN: alb = hex(0xf2b01e); rough = .34f; coat = .5f; if (sinf((h.x + h.y) * 34) > .0f && h.y < -.62f) alb = hex(0x1c1f24); break;
        case DRAKE: alb = hex(0xd9472b); rough = .4f; break;
        case WARLORD: alb = hex(0x2c3037); rough = .55f; metal = .6f; break;
        case NITRO: alb = hex(0xff2f9a); rough = .2f; coat = .9f; break;
        case SENTINEL: alb = hex(0x252b34); rough = .32f; coat = .5f; break;
        case KNIGHT: alb = mul(hex(0x5a6378), .8f + fbm(mul(h, 5)) * .4f); rough = .26f; metal = 1; break;
      } break;
    case M_TRIM: switch (who) {
        case SKULL: case KNIGHT: case ONI: case WARLORD: alb = hex(0xe0a53a); rough = .24f; metal = 1; break;
        case GLADIATOR: alb = hex(0xf2c65a); rough = .22f; metal = 1; break;
        case DRAKE: alb = mixv(hex(0x17161a), hex(0xc98a3c), step01(.95f, 1.75f, len(h))); rough = .30f; break;
        default: alb = hex(0xd8342c); rough = .26f; coat = .8f; break;
      } break;
    case M_BONE: {
      float a = fbm(mul(h, 6)); alb = mixv(hex(0xe9dec2), hex(0xa88f66), step01(.50f, .85f, a) * .7f); rough = .48f; spec = .05f;
      if (who == WARLORD) alb = mixv(hex(0xe8d7b0), hex(0x3a2a1e), step01(1.15f, 1.70f, h.y)); 
      if (who == SKULL) { float ck = fabsf(noise(add(mul(h, 2.2f), v(1, 6, 2))) - .5f); alb = mul(alb, .45f + .55f * step01(0, .022f, ck)); bumpAmt = .18f; bs = v(24, 24, 24); }
      if (who == SHARK) alb = hex(0xf6f4ea);
      break;
    }
    case M_CREST: alb = who == KNIGHT ? hex(0x6b2fc4) : hex(0xc41f1f); rough = .8f; bumpAmt = .7f; bs = v(46, 6, 46); break;
    case M_FLAME: { float t = step01(.75f, 1.65f, h.y); alb = hex(0x601000); rough = .6f; glow = mul(mixv(hex(0xff3408), hex(0xffd040), t), 1.15f + .5f * noise(mul(h, 5))); break; }
    case M_VOID: {
      alb = v(.010f, .010f, .014f); rough = .7f;
      float lit = 0;
      switch (who) {
        case ONI: lit = eyeLight(h.x, h.y, .315f, .035f, .115f, .060f, .25f); break;
        case SKULL: lit = eyeLight(h.x, h.y, .33f, .02f, .115f, .115f, 0); break;
        case TITAN: lit = eyeLight(h.x, h.y, .36f, .11f, .25f, .085f, .30f); break;
        case DRAKE: lit = eyeLight(h.x, h.y, .345f, .19f, .135f, .085f, .35f); break;
        case GLADIATOR: lit = eyeLight(h.x, h.y, .325f, .05f, .135f, .075f, .22f); break;
        case WARLORD: lit = eyeLight(h.x, h.y, .32f, .02f, .120f, .085f, .15f); break;
        case MAGMA: lit = eyeLight(h.x, h.y, .315f, .02f, .160f, .080f, .35f);
          if (h.y < -.25f) lit += .55f; break;
        case KNIGHT: lit = eyeLight(h.x, h.y, .30f, .12f, .170f, .075f, .20f); break;
        default: break;
      }
      glow = mul(L.iris, lit * 2.6f); break;
    }
    case M_VISOR: {
      alb = v(.010f, .010f, .016f); rough = .06f; coat = 1;
      if (who == SENTINEL) {
        float x = h.x - gazeX * .10f, y = h.y - .08f - gazeY * .10f, r = sqrtf(x * x + y * y);
        float R = mood == SHOCK ? .085f : mood == FOCUS ? .115f : mood == AIR ? .17f : .145f;
        float lid = mood == BLINK ? .02f : mood == FOCUS ? .10f : mood == SAD ? .03f : 1;
        float core = step01(R + .02f, R - .02f, r), ring = expf(-fabsf(r - .25f) * 60) * .8f;
        float cut = mood == HAPPY ? step01(-.03f, .02f, y + .04f - x * x * 1.5f) : step01(lid + .02f, lid - .01f, y);
        if (mood == BLINK) cut *= step01(-.05f, -.02f, y);
        glow = add(mul(L.iris, (core * 2.8f + .5f * expf(-r * 7) + ring) * cut), mul(v(1, .85f, .8f), step01(R * .45f, R * .2f, r) * 2 * cut));
      } else {
        alb = mixv(hex(0x2a0a3c), hex(0x05203c), step01(-.1f, .4f, h.y));
        glow = mul(L.iris, eyeLight(h.x, h.y, .36f, .12f, .23f, .070f, .45f) * 1.9f);
      }
      break;
    }
    case M_LEAF: alb = hex(0x6fc23a); rough = .4f; sss = .5f; break;
    case M_RUBBER: alb = hasBody && !(who == BOLT && p.y > -.95f) ? mul(kitDark, .75f) : hex(0x1b222b); rough = .80f; break;
    case M_SCREEN: {
      alb = v(.006f, .008f, .014f); rough = .07f; coat = 1;
      float gx = gazeX * .16f, gy = gazeY * .18f;
      float lit = 0;
      for (int s = -1; s <= 1; s += 2) {
        float x = h.x - s * .31f - gx, y = h.y - .10f - gy, dd;
        if (mood == HAPPY) dd = fmaxf(fabsf(sqrtf(x * x + (y + .06f) * (y + .06f)) - .145f) - .034f, -(y + .02f));
        else if (mood == BLINK) dd = fmaxf(fabsf(x) - .14f, fabsf(y) - .022f);
        else {
          float hh = mood == SHOCK ? .215f : mood == AIR ? .195f : mood == FOCUS ? .15f : mood == SAD ? .12f : .17f, ww = mood == SHOCK ? .145f : .115f;
          float bx = fabsf(x) - ww + .07f, by = fabsf(y) - hh + .07f;
          dd = sqrtf(fmaxf(bx, 0) * fmaxf(bx, 0) + fmaxf(by, 0) * fmaxf(by, 0)) - .07f;
          if (mood == FOCUS) dd = fmaxf(dd, y - .055f - s * x * .55f);
          if (mood == SAD) dd = fmaxf(dd, y - .03f + s * x * .6f);
        }
        lit += step01(.012f, -.012f, dd) + .22f * expf(-fmaxf(dd, 0) * 15);
      }
      float mx = h.x - gx, t = mx / mouthW, my = h.y + .25f - gy * .5f, dm;
      if (open_ > 0) dm = fmaxf(fabsf(my - smile * .05f * (t * t - .4f) + (mood == HAPPY ? open_ * .25f : 0)) - open_ * .55f * sqrtf(fmaxf(0, 1 - t * t)), fabsf(mx) - mouthW);
      else dm = fmaxf(fabsf(my - smile * .075f * (t * t - .35f)) - .020f, fabsf(mx) - mouthW * .72f);
      lit += step01(.010f, -.010f, dm) * .9f + .14f * expf(-fmaxf(dm, 0) * 18);
      V c = mood == SAD ? hex(0x5b8cff) : mood == SHOCK ? hex(0xffb03a) : mood == FOCUS ? hex(0xff7a3a) : L.iris;
      glow = mul(c, lit * 2.4f * (.90f + .10f * sinf(h.y * 130)));
      break;
    }
    case M_JERSEY: alb = kitMain; rough = .66f; bumpAmt = .10f; bs = v(52, 52, 52); break;
    case M_JERSEY2: alb = kitTrim; rough = .6f; break;
    case M_SLEEVE: alb = mul(kitDark, 1.15f); rough = .60f; break;
    case M_SHOE: alb = v(.84f, .84f, .82f); rough = .42f; break;
    case M_SOLE: alb = q_sole(p); rough = .55f; break;
  }
  if (bumpAmt > 0) {
    V b = mulv(rotZ(rotY(h, .5f), .31f), bs); float e = .35f, c = noise(b);
    V g = v(noise(add(b, v(e, 0, 0))) - c, noise(add(b, v(0, e, 0))) - c, noise(add(b, v(0, 0, e))) - c);
    n = norm(sub(n, mul(g, bumpAmt * 1.6f)));
    if (dot(n, vw) < .02f) n = norm(add(n, mul(vw, .05f - dot(n, vw))));
  }
  V key = norm(v(-.50f, .74f, .66f)), rimA = norm(v(.92f, .34f, -.42f)), rimB = norm(v(-.86f, .20f, -.58f)), fill = norm(v(.66f, .10f, .85f));
  V off = add(p, mul(n, .012f));
  float sh = shadow(off, key, 7), ao = 0, sc = 1;
  for (int i = 1; i <= 5; i++) { float t = .02f + .062f * i; ao += (t - dist(add(p, mul(n, t)))) * sc; sc *= .78f; }
  ao = clampf(1 - ao * 1.5f, 0, 1);
  if (m == M_EYE) ao = .55f + ao * .45f;
  float nk = dot(n, key), nv = fmaxf(dot(n, vw), .02f);
  // Skin: light wraps and warms past the shadow edge.
  V dif;
  if (sss > 0) {
    V w = v(.34f, .13f, .08f);
    dif = v(clampf((nk + w.x) / (1 + w.x), 0, 1), clampf((nk + w.y) / (1 + w.y), 0, 1), clampf((nk + w.z) / (1 + w.z), 0, 1));
    dif = mixv(v(fmaxf(nk, 0), fmaxf(nk, 0), fmaxf(nk, 0)), dif, sss);
    dif = mulv(dif, v(mixf(sh, 1, .16f * sss), mixf(sh, 1, .06f * sss), mixf(sh, 1, .04f * sss)));
  } else dif = mul(v(1, 1, 1), fmaxf(nk, 0) * sh);
  V light = mul(mulv(dif, v(1.0f, .955f, .88f)), 2.55f);
  V amb = mixv(v(.36f, .30f, .30f), v(.62f, .70f, .84f), n.y * .5f + .5f);
  light = add(light, mul(amb, ao * .62f));
  light = add(light, mul(v(.80f, .84f, 1.0f), fmaxf(dot(n, fill), 0) * ao * .50f));
  float rA = fmaxf(dot(n, rimA), 0) * ao, rB = fmaxf(dot(n, rimB), 0) * ao;
  light = add(light, add(mul(v(.62f, .82f, 1.0f), rA * 1.5f), mul(v(1.0f, .78f, .58f), rB * .9f)));
  if (sss > 0) light = add(light, mul(v(.55f, .12f, .06f), (1 - ao) * .35f * sss));
  int skin = m == M_SKIN || m == M_LID || m == M_LIP;
  if (skin) light = mulv(light, v(.76f, .71f, .68f));
  V col = mulv(alb, mul(light, (1 - metal) * .60f));
  // Highlights.
  V f0 = mixv(v(spec, spec, spec), alb, metal);
  float s1 = ggx(n, vw, key, fmaxf(rough, .10f)) * sh * 2.7f, s2 = ggx(n, vw, rimA, fmaxf(rough, .14f)) * ao * 2.4f;
  col = add(col, mulv(f0, add(mul(v(1, .95f, .87f), s1 * 3.0f), mul(v(.65f, .83f, 1), s2 * 3.0f))));
  V rf = sub(rd, mul(n, 2 * dot(rd, n)));
  float fr = powf(1 - nv, 5);
  V env = sky(rf);
  env = v(fminf(env.x, 6), fminf(env.y, 6), fminf(env.z, 6));
  float gl = (1 - rough) * (1 - rough);
  if (metal > 0) col = add(col, mul(alb, .30f * ao));
  if (metal > 0) col = add(col, mul(mulv(mixv(alb, v(1, 1, 1), fr), env), .75f * (.45f + ao * .55f)));
  else col = add(col, mul(env, (spec + (1 - spec) * fr * .6f) * (gl * .8f + coat * .9f) * (.35f + ao * .65f)));
  if (skin) col = mul(col, .96f);
  // Soft fresnel edge separates the silhouette from any court.
  col = add(col, mul(mulv(mixv(alb, v(1, 1, 1), .45f), v(.75f, .88f, 1.0f)), powf(1 - nv, 3.2f) * (skin ? .20f : .34f) * ao * (n.x > -.2f ? 1 : .55f)));
  if (m == M_EYE && who != MOSS) {
    float side = h.x > 0 ? 1 : -1;
    V e = norm(sub(h, v(side * L.eyeX, .02f, EZ)));
    V g1 = norm(v(gazeX * .42f - .24f, sinf(gazeY) + .25f, 1)), g2 = norm(v(gazeX * .42f + .25f, sinf(gazeY) - .20f, 1));
    col = add(col, mul(v(1, 1, 1), step01(.976f, .985f, dot(e, g1)) * 1.6f + step01(.990f, .995f, dot(e, g2)) * .55f));
  }
  return add(col, glow);
}

static float aces(float x) { x *= .80f; return clampf(x * (2.51f * x + .03f) / (x * (2.43f * x + .59f) + .14f), 0, 1); }

int main(int argc, char **argv) {
  if (argc < 7) return 1;
  const char *kind = argv[1];
  int a = atoi(argv[2]), b = atoi(argv[3]), size = atoi(argv[5]), spp = atoi(argv[6]);
  float yaw = atof(argv[4]);
  V kits[3][3] = {
    { hex(0x2f9a5a), hex(0x14402a), hex(0xf4f7ec) },
    { hex(0xf0703c), hex(0x5a2414), hex(0xfff3e4) },
    { hex(0x2b3342), hex(0x1d2431), hex(0xf2f4f7) } };
  float span = 1.72f, cy = .12f; // half-height of the view, and its centre
  int W = size, Hh = size;
  hasHead = 1;
  if (!strcmp(kind, "head")) { setup(a, b, yaw); headYaw = yaw * .62f; headPitch = -.03f; }
  else if (!strcmp(kind, "body")) { setup(0, 0, 0); hasHead = 0; hasBody = 1; poseFor(b); kitMain = kits[a][0]; kitDark = kits[a][1]; kitTrim = kits[a][2]; span = 1.55f; cy = -.72f; }
  else {
    unsigned accent[8] = { 0xd8402c, 0xf0641e, 0x2f7fb8, 0x5f8a35, 0x8a3fe0, 0x128a82, 0xf0701e, 0x2d8fe0 };
    setup(a, b, yaw); headYaw = yaw * .62f; headPitch = -.02f; hasBody = 1; hero = 1; poseFor(20);
    kitMain = hex(accent[a & 7]); kitDark = kits[2][1]; kitTrim = kits[2][2];
    span = 2.52f; cy = -.78f; W = size * 4 / 5;
    // "body" and "helm" give the two layers of a portrait with a helmet on.
    if (!strcmp(kind, "hero-body")) hasHead = 0;
    if (!strcmp(kind, "hero-helm")) hasBody = 0;
  }
  if (hasHead && who < BOLT) buildDepth();
  unsigned char *out = calloc(W * Hh, 4);
  int g = (int)(sqrtf(spp) + .5f);
#pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < Hh; j++) for (int i = 0; i < W; i++) {
    V sum = v(0, 0, 0); float cov = 0;
    for (int s = 0; s < g * g; s++) {
      float px = (i + (s % g + .5f) / g - W * .5f) / (Hh * .5f) * span, py = cy - (j + (s / g + .5f) / g - Hh * .5f) / (Hh * .5f) * span;
      V ro = v(px * .78f, cy + (py - cy) * .78f + .10f, 9), rd = norm(sub(v(px, py, 0), ro));
      float t = 5.5f; int m = 0, hit = 0;
      for (int k = 0; k < 130 && t < 13; k++) { float d = map(add(ro, mul(rd, t)), &m); if (d < .0011f) { hit = 1; break; } t += d * .80f; }
      if (!hit) continue;
      V c = shade(add(ro, mul(rd, t)), rd, m);
      sum = add(sum, v(aces(c.x), aces(c.y), aces(c.z))); cov += 1;
    }
    if (cov > 0) {
      unsigned char *o = out + (j * W + i) * 4;
      o[0] = 255 * powf(sum.x / cov, 1 / 2.2f) + .5f; o[1] = 255 * powf(sum.y / cov, 1 / 2.2f) + .5f; o[2] = 255 * powf(sum.z / cov, 1 / 2.2f) + .5f; o[3] = 255 * cov / (g * g) + .5f;
    }
  }
  fwrite(out, 4, W * Hh, stdout);
  return 0;
}
