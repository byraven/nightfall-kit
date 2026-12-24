// Nightfall engine, light baker: multi-bounce diffuse global illumination into a lightmap atlas.
//
// Reads scene.txt (written by engine/export.mjs), gives every box face its own chart in an
// atlas, and path-traces the INDIRECT irradiance at every texel: sky through the openings
// plus every bounce of sun and sky light (default 3 bounces). Direct sunlight is NOT baked:
// the viewer draws it in real time with a shadow map, so it stays razor sharp and can move.
//
// Output: lightmap.bin (float32 RGB, width*height*3) and lightmap.json (atlas + charts).
// Units match three.js: the viewer feeds the texel straight into material.lightMap as
// irradiance, and three applies albedo/pi, the same Lambert term the baker uses.
//
// build:  nf.py does it: c++ -std=c++20 -O3 -ffast-math -pthread bake.cpp -o bake
// run:    ./bake scene.txt [--spp 256] [--bounces 3] [--density 1.0]
// Standard library only.

#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <fstream>
#include <sstream>
#include <string>
#include <thread>
#include <vector>

struct V3 { float x = 0, y = 0, z = 0; };
static inline V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V3 operator*(V3 a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V3 operator*(V3 a, V3 b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V3 cross(V3 a, V3 b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline float len(V3 a) { return std::sqrt(dot(a, a)); }
static inline V3 norm(V3 a) { return a * (1.f / len(a)); }
static inline float comp(V3 a, int i) { return i == 0 ? a.x : i == 1 ? a.y : a.z; }
static inline void setc(V3& a, int i, float v) { (i == 0 ? a.x : i == 1 ? a.y : a.z) = v; }

struct Box { V3 lo, hi; int mat; bool chart = true; };
struct Lamp { V3 p, I, dir; float coneCos = -2, penCos = 1, cutoff = 0; V3 jit; };
struct Scene { std::vector<Box> boxes; std::vector<V3> albedo; std::vector<Lamp> lamps; V3 sunDir, sunRad, zen, hor, gnd;
  bool probes = false; V3 pmin; float pstep = 1; int pdim[3] = {0, 0, 0}; };

// ---------- BVH over boxes ----------
struct Node { V3 lo, hi; int left = -1, right = -1, first = 0, count = 0; };
struct BVH {
  std::vector<Node> nodes; std::vector<int> idx; const std::vector<Box>* boxes = nullptr;
  void build(const std::vector<Box>& b) {
    boxes = &b; idx.resize(b.size());
    for (size_t i = 0; i < b.size(); i++) idx[i] = (int)i;
    nodes.reserve(b.size() * 2); split(0, (int)b.size());
  }
  int split(int first, int count) {
    Node n; n.lo = {1e30f, 1e30f, 1e30f}; n.hi = {-1e30f, -1e30f, -1e30f};
    for (int i = first; i < first + count; i++) {
      const Box& b = (*boxes)[idx[i]];
      n.lo = {std::min(n.lo.x, b.lo.x), std::min(n.lo.y, b.lo.y), std::min(n.lo.z, b.lo.z)};
      n.hi = {std::max(n.hi.x, b.hi.x), std::max(n.hi.y, b.hi.y), std::max(n.hi.z, b.hi.z)};
    }
    int id = (int)nodes.size(); nodes.push_back(n);
    if (count <= 4) { nodes[id].first = first; nodes[id].count = count; return id; }
    V3 ext = n.hi - n.lo; int ax = ext.x > ext.y ? (ext.x > ext.z ? 0 : 2) : (ext.y > ext.z ? 1 : 2);
    int mid = first + count / 2;
    std::nth_element(idx.begin() + first, idx.begin() + mid, idx.begin() + first + count, [&](int a, int b) {
      const Box &A = (*boxes)[a], &B = (*boxes)[b];
      return comp(A.lo, ax) + comp(A.hi, ax) < comp(B.lo, ax) + comp(B.hi, ax);
    });
    int l = split(first, mid - first), r = split(mid, first + count - mid);
    nodes[id].left = l; nodes[id].right = r; return id;
  }
  static inline bool slab(V3 lo, V3 hi, V3 o, V3 inv, float tmax, float& tn, float& tf) {
    float t1 = (lo.x - o.x) * inv.x, t2 = (hi.x - o.x) * inv.x;
    tn = std::min(t1, t2); tf = std::max(t1, t2);
    t1 = (lo.y - o.y) * inv.y; t2 = (hi.y - o.y) * inv.y;
    tn = std::max(tn, std::min(t1, t2)); tf = std::min(tf, std::max(t1, t2));
    t1 = (lo.z - o.z) * inv.z; t2 = (hi.z - o.z) * inv.z;
    tn = std::max(tn, std::min(t1, t2)); tf = std::min(tf, std::max(t1, t2));
    return tf >= std::max(tn, 0.f) && tn < tmax;
  }
  // nearest hit; returns box index or -1, fills t and outward normal
  int hit(V3 o, V3 d, float tmax, float& tOut, V3& nOut, bool any = false) const {
    V3 inv = {1.f / d.x, 1.f / d.y, 1.f / d.z};
    int stack[64], sp = 0, best = -1; stack[sp++] = 0; float bestT = tmax;
    while (sp) {
      const Node& n = nodes[stack[--sp]]; float tn, tf;
      if (!slab(n.lo, n.hi, o, inv, bestT, tn, tf)) continue;
      if (n.count) {
        for (int i = n.first; i < n.first + n.count; i++) {
          const Box& b = (*boxes)[idx[i]];
          if (slab(b.lo, b.hi, o, inv, bestT, tn, tf) && tn > 1e-4f) {
            bestT = tn; best = idx[i];
            if (any) { tOut = tn; return best; }
          }
        }
      } else { stack[sp++] = n.left; stack[sp++] = n.right; }
    }
    if (best >= 0) {
      tOut = bestT; V3 p = o + d * bestT; const Box& b = (*boxes)[best];
      float m = 1e30f; nOut = {0, 1, 0};
      for (int a = 0; a < 3; a++) {
        float dl = std::fabs(comp(p, a) - comp(b.lo, a)), dh = std::fabs(comp(p, a) - comp(b.hi, a));
        if (dl < m) { m = dl; nOut = {0, 0, 0}; setc(nOut, a, -1); }
        if (dh < m) { m = dh; nOut = {0, 0, 0}; setc(nOut, a, 1); }
      }
    }
    return best;
  }
  // is p strictly inside any box (with a margin)? used to discard buried texels
  bool inside(V3 p, float m) const {
    int stack[64], sp = 0; stack[sp++] = 0;
    while (sp) {
      const Node& n = nodes[stack[--sp]];
      if (p.x < n.lo.x || p.y < n.lo.y || p.z < n.lo.z || p.x > n.hi.x || p.y > n.hi.y || p.z > n.hi.z) continue;
      if (n.count) {
        for (int i = n.first; i < n.first + n.count; i++) {
          const Box& b = (*boxes)[idx[i]];
          if (p.x > b.lo.x + m && p.y > b.lo.y + m && p.z > b.lo.z + m && p.x < b.hi.x - m && p.y < b.hi.y - m && p.z < b.hi.z - m) return true;
        }
      } else { stack[sp++] = n.left; stack[sp++] = n.right; }
    }
    return false;
  }
};

// ---------- sampling ----------
struct Rng { uint64_t s; float next() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return (s >> 40) * (1.f / 16777216.f); } };
static V3 cosineDir(V3 n, Rng& r) {
  float u = r.next(), v = r.next(), rad = std::sqrt(u), phi = 6.2831853f * v;
  V3 t = std::fabs(n.x) > 0.5f ? norm(cross({0, 1, 0}, n)) : norm(cross({1, 0, 0}, n));
  V3 b = cross(n, t);
  return norm(t * (rad * std::cos(phi)) + b * (rad * std::sin(phi)) + n * std::sqrt(std::max(0.f, 1 - u)));
}

static const Scene* S; static const BVH* B;
static V3 sky(V3 d) {
  if (d.y < 0) return S->gnd;
  float k = std::pow(d.y, 0.5f);
  return S->hor * (1 - k) + S->zen * k;
}
// incoming radiance along a ray (diffuse path tracing with next-event estimation of the sun)
static V3 radiance(V3 o, V3 d, int depth, int maxDepth, Rng& r) {
  float t; V3 n;
  int hb = B->hit(o, d, 1e4f, t, n);
  if (hb < 0) return sky(d);
  V3 p = o + d * t + n * 1e-3f, a = S->albedo[S->boxes[hb].mat];
  V3 L = {0, 0, 0};
  float c = dot(n, S->sunDir);
  if (c > 0) { float ts; V3 ns; if (B->hit(p, S->sunDir, 1e4f, ts, ns, true) < 0) L = S->sunRad * (c / 3.14159265f); }
  // Direct light of the real lamp rig at the secondary hit (spot cones, three.js falloff).
  // Two shadow rays per hit, lamps picked by their unshadowed contribution.
  const int NL = (int)S->lamps.size();
  if (NL) {
    auto atten = [](const Lamp& l, float d) {
      float f = 1.f / std::max(d * d, .01f);
      if (l.cutoff > 0) { float q = d / l.cutoff; q = std::max(0.f, 1.f - q * q * q * q); f *= q * q; }
      return f;
    };
    auto cone = [](const Lamp& l, V3 dir) {
      if (l.coneCos < -1.5f) return 1.f;
      float c = -dot(dir, l.dir); if (c <= l.coneCos) return 0.f; if (c >= l.penCos) return 1.f;
      float t = (c - l.coneCos) / (l.penCos - l.coneCos); return t * t * (3 - 2 * t);
    };
    float w[64], tot = 0;
    for (int i = 0; i < NL; i++) {
      const Lamp& l = S->lamps[i]; V3 v = l.p - p; float d = len(v); V3 dir = v * (1.f / d); float c = dot(n, dir);
      w[i] = c > 0 ? (l.I.x + l.I.y + l.I.z + 1e-3f) * c * atten(l, d) * (cone(l, dir) + .02f) : 0.f; tot += w[i];
    }
    if (tot > 0) for (int sN = 0; sN < 2; sN++) {
      float u = r.next() * tot; int k = 0; for (; k < NL - 1; k++) { if (u < w[k]) break; u -= w[k]; }
      if (w[k] <= 0) continue;
      const Lamp& l = S->lamps[k];
      V3 at = l.p + V3{(r.next() * 2 - 1) * l.jit.x, (r.next() * 2 - 1) * l.jit.y, (r.next() * 2 - 1) * l.jit.z};
      V3 v = at - p; float d = len(v); V3 dir = v * (1.f / d); float c = dot(n, dir); float t2; V3 n2;
      if (c > 0 && B->hit(p, dir, d, t2, n2, true) < 0)
        L = L + l.I * (c * atten(l, d) * cone(l, dir) / (3.14159265f * 2.f * w[k] / tot));
    }
  }
  if (depth < maxDepth) L = L + radiance(p, cosineDir(n, r), depth + 1, maxDepth, r);
  return a * L; // Lambert with cosine sampling: albedo * (E_direct/pi + L_in)
}

struct Chart { int box, face, x, y, w, h; V3 o, u, v, n; };

int main(int argc, char** argv) {
  if (argc < 2) { std::fprintf(stderr, "usage: bake scene.txt [--spp N] [--bounces N] [--density K]\n"); return 1; }
  int spp = 256, bounces = 3, probeSpp = 128, onlyProbes = 0; float densityK = 1.f;
  for (int i = 2; i + 1 < argc; i += 2) {
    std::string k = argv[i];
    if (k == "--spp") spp = std::atoi(argv[i + 1]);
    else if (k == "--bounces") bounces = std::atoi(argv[i + 1]);
    else if (k == "--density") densityK = (float)std::atof(argv[i + 1]);
    else if (k == "--probe-spp") probeSpp = std::atoi(argv[i + 1]);
    else if (k == "--only-probes") onlyProbes = std::atoi(argv[i + 1]);
  }
  Scene sc; std::ifstream in(argv[1]); std::string line;
  while (std::getline(in, line)) {
    std::istringstream ss(line); std::string tag; ss >> tag;
    if (tag == "sun") ss >> sc.sunDir.x >> sc.sunDir.y >> sc.sunDir.z >> sc.sunRad.x >> sc.sunRad.y >> sc.sunRad.z;
    else if (tag == "lamp") { Lamp l; float ang, pen; ss >> l.p.x >> l.p.y >> l.p.z >> l.I.x >> l.I.y >> l.I.z >> l.dir.x >> l.dir.y >> l.dir.z >> ang >> pen >> l.cutoff >> l.jit.x >> l.jit.y >> l.jit.z;
      if (len(l.dir) > 0) { l.dir = norm(l.dir); l.coneCos = std::cos(ang); l.penCos = std::cos(ang * (1 - pen)); } sc.lamps.push_back(l); }
    else if (tag == "probes") { sc.probes = true; ss >> sc.pmin.x >> sc.pmin.y >> sc.pmin.z >> sc.pstep >> sc.pdim[0] >> sc.pdim[1] >> sc.pdim[2]; }
    else if (tag == "sky") ss >> sc.zen.x >> sc.zen.y >> sc.zen.z >> sc.hor.x >> sc.hor.y >> sc.hor.z >> sc.gnd.x >> sc.gnd.y >> sc.gnd.z;
    else if (tag == "mat") { V3 a; ss >> a.x >> a.y >> a.z; sc.albedo.push_back(a); }
    else if (tag == "box" || tag == "occluder") {
      Box b; ss >> b.lo.x >> b.lo.y >> b.lo.z >> b.hi.x >> b.hi.y >> b.hi.z >> b.mat;
      if (!ss || b.mat < 0 || b.mat >= (int)sc.albedo.size()) {
        std::fprintf(stderr, "Invalid %s record\n", tag.c_str());
        return 2;
      }
      // Match thin custom-rendered sheet metal in the BVH without emitting a second mesh face.
      b.chart = tag == "box"; sc.boxes.push_back(b);
    }
  }
  sc.sunDir = norm(sc.sunDir);
  BVH bvh; bvh.build(sc.boxes); S = &sc; B = &bvh;

  // ---- irradiance probes: ambient cube (+X,-X,+Y,-Y,+Z,-Z) on a regular grid ----
  // Each value is irradiance E(axis) = pi * mean(L) over the cosine lobe, same units as the
  // lightmap. Probes buried in a box are rebuilt from their valid neighbours (no leaks).
  auto bakeProbes = [&]() {
    if (!sc.probes) return;
    const int nx = sc.pdim[0], ny = sc.pdim[1], nz = sc.pdim[2], N = nx * ny * nz;
    std::vector<V3> pr((size_t)N * 6); std::vector<char> ok(N, 0);
    auto p0 = std::chrono::steady_clock::now();
    std::atomic<int> nextP{0}; std::vector<std::thread> th;
    int nT = (int)std::max(1u, std::thread::hardware_concurrency());
    for (int t = 0; t < nT; t++) th.emplace_back([&] {
      for (int id; (id = nextP++) < N;) {
        int i = id % nx, j = (id / nx) % ny, k = id / (nx * ny);
        V3 p = sc.pmin + V3{i * sc.pstep, j * sc.pstep, k * sc.pstep};
        if (bvh.inside(p, -0.02f)) continue;
        ok[id] = 1;
        for (int a = 0; a < 6; a++) {
          V3 n{0, 0, 0}; setc(n, a / 2, a % 2 ? -1.f : 1.f);
          Rng r{0xC0FFEEull ^ ((uint64_t)id << 20) ^ (uint64_t)(a * 7919)}; r.next();
          V3 sum{0, 0, 0};
          for (int sN = 0; sN < probeSpp; sN++) sum = sum + radiance(p, cosineDir(n, r), 1, bounces, r);
          pr[(size_t)id * 6 + a] = sum * (3.14159265f / probeSpp);
        }
      }
    });
    for (auto& t : th) t.join();
    int filled = 0;
    for (int pass = 0; pass < 12; pass++) {
      std::vector<char> nok = ok; std::vector<V3> npr = pr;
      for (int id = 0; id < N; id++) {
        if (ok[id]) continue;
        int i = id % nx, j = (id / nx) % ny, k = id / (nx * ny); float c = 0; V3 acc[6];
        for (int dk = -1; dk <= 1; dk++) for (int dj = -1; dj <= 1; dj++) for (int di = -1; di <= 1; di++) {
          int ii = i + di, jj = j + dj, kk = k + dk; if (ii < 0 || jj < 0 || kk < 0 || ii >= nx || jj >= ny || kk >= nz) continue;
          int q = ii + jj * nx + kk * nx * ny; if (!ok[q]) continue;
          for (int a = 0; a < 6; a++) acc[a] = acc[a] + pr[(size_t)q * 6 + a]; c++;
        }
        if (c > 0) { for (int a = 0; a < 6; a++) npr[(size_t)id * 6 + a] = acc[a] * (1.f / c); nok[id] = 1; filled++; }
      }
      ok.swap(nok); pr.swap(npr);
    }
    std::ofstream pb("probes.bin", std::ios::binary);
    pb.write((const char*)pr.data(), (std::streamsize)(pr.size() * sizeof(V3)));
    std::ofstream pj("probes.json");
    pj << "{\"min\":[" << sc.pmin.x << "," << sc.pmin.y << "," << sc.pmin.z << "],\"step\":" << sc.pstep
       << ",\"dim\":[" << nx << "," << ny << "," << nz << "],\"spp\":" << probeSpp << ",\"bounces\":" << bounces << "}\n";
    double ps = std::chrono::duration<double>(std::chrono::steady_clock::now() - p0).count();
    std::printf("probes %dx%dx%d (%d rebuilt), %d spp per axis: %.1f s\n", nx, ny, nz, filled, probeSpp, ps);
  };
  if (onlyProbes) { bakeProbes(); return 0; }

  // ---- charts: one per box face; texel density by material (texels per metre) ----
  const float density[] = {10, 8, 12, 14, 18, 16};
  std::vector<Chart> charts;
  for (int bi = 0; bi < (int)sc.boxes.size(); bi++) {
    const Box& b = sc.boxes[bi];
    if (!b.chart) continue;
    float D = density[std::min(b.mat, 5)] * densityK;
    for (int f = 0; f < 6; f++) {
      int a = f / 2, s = f % 2, ua = (a + 1) % 3, va = (a + 2) % 3;
      Chart c; c.box = bi; c.face = f; c.n = {0, 0, 0}; setc(c.n, a, s ? 1.f : -1.f);
      c.o = b.lo; if (s) setc(c.o, a, comp(b.hi, a));
      c.u = {0, 0, 0}; setc(c.u, ua, comp(b.hi, ua) - comp(b.lo, ua));
      c.v = {0, 0, 0}; setc(c.v, va, comp(b.hi, va) - comp(b.lo, va));
      if (dot(cross(c.u, c.v), c.n) < 0) { V3 t = c.u; c.u = c.v; c.v = t; } // keep u x v = outward normal
      c.w = std::max(2, (int)std::ceil(len(c.u) * D)); c.h = std::max(2, (int)std::ceil(len(c.v) * D));
      charts.push_back(c);
    }
  }
  // ---- shelf packing, 2 texel padding ----
  const int W = 2048, PAD = 2; std::vector<int> order(charts.size());
  for (size_t i = 0; i < order.size(); i++) order[i] = (int)i;
  std::sort(order.begin(), order.end(), [&](int a, int b) { return charts[a].h > charts[b].h; });
  int cx = 0, cy = 0, rowH = 0;
  for (int i : order) {
    Chart& c = charts[i];
    if (cx + c.w + 2 * PAD > W) { cx = 0; cy += rowH; rowH = 0; }
    c.x = cx + PAD; c.y = cy + PAD; cx += c.w + 2 * PAD; rowH = std::max(rowH, c.h + 2 * PAD);
  }
  const int H = ((cy + rowH + 3) / 4) * 4;
  std::vector<V3> img((size_t)W * H); std::vector<int> owner((size_t)W * H, -1); // chart id of valid texels

  // ---- bake ----
  auto t0 = std::chrono::steady_clock::now();
  std::atomic<int> next{0}; int nThreads = (int)std::max(1u, std::thread::hardware_concurrency());
  std::vector<std::thread> pool;
  for (int th = 0; th < nThreads; th++) pool.emplace_back([&] {
    for (int ci; (ci = next++) < (int)charts.size();) {
      const Chart& c = charts[ci];
      for (int j = 0; j < c.h; j++) for (int i = 0; i < c.w; i++) {
        V3 p = c.o + c.u * ((i + 0.5f) / c.w) + c.v * ((j + 0.5f) / c.h) + c.n * 2e-3f;
        if (bvh.inside(p, 1e-4f)) continue; // buried under another box: filled by dilation
        Rng r{0x9E3779B97F4A7C15ull ^ ((uint64_t)ci << 32) ^ (uint64_t)(j * 4096 + i) ^ 0x1234567ull};
        r.next();
        V3 sum = {0, 0, 0};
        for (int s = 0; s < spp; s++) sum = sum + radiance(p, cosineDir(c.n, r), 1, bounces, r);
        size_t k = (size_t)(c.y + j) * W + (c.x + i);
        img[k] = sum * (3.14159265f / spp); owner[k] = ci; // irradiance E = pi * mean(L)
      }
    }
  });
  for (auto& t : pool) t.join();
  double secs = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();

  // ---- light denoise: 3x3 average inside each chart only ----
  std::vector<V3> den = img;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    size_t k = (size_t)y * W + x; if (owner[k] < 0) continue;
    V3 s = {0, 0, 0}; float n = 0;
    for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
      int xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      size_t q = (size_t)yy * W + xx; if (owner[q] != owner[k]) continue;
      s = s + img[q]; n++;
    }
    den[k] = s * (1.f / n);
  }
  img.swap(den);
  // ---- dilation: fill buried texels and padding from valid neighbours (no black seams) ----
  std::vector<char> valid((size_t)W * H); for (size_t k = 0; k < valid.size(); k++) valid[k] = owner[k] >= 0;
  for (int pass = 0; pass < 6; pass++) {
    std::vector<char> nv = valid; std::vector<V3> ni = img;
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
      size_t k = (size_t)y * W + x; if (valid[k]) continue;
      V3 s = {0, 0, 0}; float n = 0;
      for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
        int xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        size_t q = (size_t)yy * W + xx; if (valid[q]) { s = s + img[q]; n++; }
      }
      if (n > 0) { ni[k] = s * (1.f / n); nv[k] = 1; }
    }
    img.swap(ni); valid.swap(nv);
  }

  std::ofstream bin("lightmap.bin", std::ios::binary);
  bin.write((const char*)img.data(), (std::streamsize)(img.size() * sizeof(V3)));
  std::ofstream js("lightmap.json");
  js << "{\"width\":" << W << ",\"height\":" << H << ",\"spp\":" << spp << ",\"bounces\":" << bounces << ",\"charts\":[";
  for (size_t i = 0; i < charts.size(); i++) {
    const Chart& c = charts[i];
    js << (i ? "," : "") << "[" << c.box << "," << c.face << "," << c.x << "," << c.y << "," << c.w << "," << c.h << ","
       << c.o.x << "," << c.o.y << "," << c.o.z << "," << c.u.x << "," << c.u.y << "," << c.u.z << ","
       << c.v.x << "," << c.v.y << "," << c.v.z << "," << c.n.x << "," << c.n.y << "," << c.n.z << "]";
  }
  js << "]}\n";
  size_t texels = 0; for (int o : owner) texels += o >= 0;
  std::printf("baked %zu texels in %zu charts (%dx%d atlas), %d spp, %d bounces, %d threads: %.1f s\n",
              texels, charts.size(), W, H, spp, bounces, nThreads, secs);
  bakeProbes();
  return 0;
}
