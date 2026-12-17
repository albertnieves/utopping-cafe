// Off-line, deterministic 3D espresso shot. Units are pixels in the original
// 1536 x 1024 photograph. Positive y points to the back of the cup, z up.
// No physics engine or graphics context is required on a customer's phone.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;

constexpr double tau = 6.28318530718, sn = .56, cs = .828492607;
constexpr int W = 480, H = 384, OX = 240, OY = 240;
constexpr int CX = 884, CY = 446;
constexpr double gravity = 4750;
double sq(double x) { return x * x; }
double bell(double x) { return abs(x) > 4 ? 0 : exp(-x * x); }
double sat(double x) { return clamp(x, 0., 1.); }
double ramp(double a, double b, double x) {
  double t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
struct V {
  double x = 0, y = 0, z = 0;
  V operator+(V v) const { return {x + v.x, y + v.y, z + v.z}; }
  V operator-(V v) const { return {x - v.x, y - v.y, z - v.z}; }
  V operator*(double k) const { return {x * k, y * k, z * k}; }
};
double dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
V cross(V a, V b) {
  return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
}
V unit(V a) { return a * (1 / sqrt(max(1e-16, dot(a, a)))); }
V mix(V a, V b, double k) { return a + (b - a) * sat(k); }
const V eye{0, -cs, sn}, light = unit({-.76, -.44, 1});
const V hot{255, 242, 196}, black{27, 6, 2}, honey{255, 143, 21};
unsigned char photo[1024][1536][3], sheet[1086][1448][4];
V pixel(int x, int y) {
  auto *p = photo[CY + y][CX + x];
  return {double(p[0]), double(p[1]), double(p[2])};
}
V crema(double x, double y) {
  const int i = floor(x), j = floor(y);
  return mix(mix(pixel(i, j), pixel(i + 1, j), x - i),
             mix(pixel(i, j + 1), pixel(i + 1, j + 1), x - i), y - j);
}
struct Vertex {
  V p, n;
};
struct Sample {
  double depth = -1e4;
  V p, n;
  int type = 0;
};
struct Drop {
  double angle, birth, land, dist, radial, radius, tip;
};
vector<Drop> drops;
int aa, width, height;
vector<Sample> samples;
constexpr int S = 480;
double shadow[S * S];
double timeSec;
V screen(V p) {
  return {(OX + p.x) * aa, (OY - p.y * sn - p.z * cs) * aa, dot(p, eye)};
}
V sun(V p) {
  return {S / 2 + p.x - p.z * light.x / light.z,
          S / 2 + p.y - p.z * light.y / light.z, p.z};
}

// Rasterise the same surface from the camera and the key light. A depth
// buffer lets the front lip occlude the bean, the jet and far-side drops.
void triangle(const Vertex &a, const Vertex &b, const Vertex &c, int type,
              bool fromLight) {
  auto project = fromLight ? sun : screen;
  V u = project(a.p), v = project(b.p), w = project(c.p);
  const int cols = fromLight ? S : width, rows = fromLight ? S : height;
  int x0 = max(0, (int)ceil(min({u.x, v.x, w.x}) - .5)),
      x1 = min(cols - 1, (int)floor(max({u.x, v.x, w.x}) - .5));
  int y0 = max(0, (int)ceil(min({u.y, v.y, w.y}) - .5)),
      y1 = min(rows - 1, (int)floor(max({u.y, v.y, w.y}) - .5));
  if (x1 < x0 || y1 < y0)
    return;
  v = v - u;
  w = w - u;
  double det = v.x * w.y - v.y * w.x;
  if (abs(det) < 1e-9)
    return;
  for (int y = y0; y <= y1; ++y)
    for (int x = x0; x <= x1; ++x) {
      double dx = x + .5 - u.x, dy = y + .5 - u.y;
      double j = (dx * w.y - dy * w.x) / det, k = (dy * v.x - dx * v.y) / det,
             i = 1 - j - k;
      if (min({i, j, k}) < -1e-7)
        continue;
      double z = u.z + v.z * j + w.z * k;
      const int pos = y * cols + x;
      if (fromLight) {
        shadow[pos] = max(shadow[pos], z);
        continue;
      }
      auto &s = samples[pos];
      if (z > s.depth)
        s = {z, a.p * i + b.p * j + c.p * k, a.n * i + b.n * j + c.n * k, type};
    }
}
template <class Shape> void surface(int n, int m, int type, Shape shape) {
  vector<Vertex> grid(n * (m + 1));
  auto at = [&](int i, int j) -> Vertex & {
    return grid[clamp(i, 0, m) * n + (j + n) % n];
  };
  for (int i = 0; i <= m; i++)
    for (int j = 0; j < n; j++)
      at(i, j).p = shape((double)i / m, tau * j / n);
  for (int i = 0; i <= m; i++)
    for (int j = 0; j < n; j++) {
      V dr = at(i + 1, j).p - at(i - 1, j).p,
        da = at(i, j + 1).p - at(i, j - 1).p;
      at(i, j).n = unit(cross(dr, da));
    }
  for (int i = 0; i < m; i++)
    for (int j = 0; j < n; j++) {
      auto &a = at(i, j), &b = at(i + 1, j), &c = at(i + 1, j + 1),
           &d = at(i, j + 1);
      for (bool sunView : {false, true}) {
        if (sunView && max({a.p.z, b.p.z, c.p.z, d.p.z}) < 2)
          continue;
        triangle(a, b, c, type, sunView);
        triangle(a, c, d, type, sunView);
      }
    }
}
// The main drop detaches at the neck with a little lateral velocity.
// Use the same flight for both the drop and its secondary impact.
constexpr double splitTime = .385, fallTime = .457, apex = 206;
double heightAt(double t) { return apex - gravity * .5 * sq(t - fallTime); }
V path(double t) {
  const double neck = heightAt(min(t, splitTime));
  return {.059 * neck + 29 * max(0., t - splitTime),
          .024 * neck + 8 * max(0., t - splitTime), heightAt(t)};
}
const V landing = path(fallTime + sqrt(2 * apex / gravity));
// A dispersing wave packet. Each crest fades and broadens as it travels.
double wave(double r, double age, double velocity, double amp) {
  if (age < 0)
    return 0;
  double x = r - age * velocity;
  double width = 13 + age * 18;
  return amp * ramp(0, .085, age) * exp(-2.2 * age) * bell(x / (width * 2.15)) *
         cos(2.5 * x / width);
}
double crest(double a) {
  double h = 0;
  for (auto &d : drops) {
    double delta = abs(a - d.angle);
    h += d.tip * bell(min(delta, tau - delta) / (.076 + d.radius * .006));
  }
  return h;
}
void pool(double t) {
  const int n = 336;
  array<double, n> tips;
  for (int j = 0; j < n; j++)
    tips[j] = crest(tau * j / n);
  surface(n, 172, 1, [&](double u, double a) {
    double r = .01 + 225 * u, x = r * cos(a), y = r * sin(a);
    double dist =
        r * (1 + .013 * sin(5 * a + 11 * t) + .014 * cos(3 * a - 8 * t)) +
        .008 * x;
    double edge = ramp(220, 186, r);
    const double second = sqrt(sq(x - landing.x) + sq(y - landing.y));
    double z = wave(dist - 25, t, 360, 11) + wave(409 - dist, t, 360, -6.5) +
               wave(dist, t - .215, 350, -8.5) + wave(dist, t - .51, 360, 7) +
               wave(second - 8, t - .746, 340, 9.0) -
               wave(second, t - .874, 320, 3.5);
    double height = ramp(0, .16, t) * ramp(.38, .16, t);
    double radius = 31 + 154 * t + 4 * sin(3 * a + .6) + 2 * cos(7 * a);
    double peak = tips[lround(a * n / tau) % n];
    double lip =
        height * (39 + 8 * cos(4 * a + 1.8) + 5 * sin(7 * a - 2) +
                  3 * sin(13 * a + 5 * t) + .79 * peak * ramp(.28, .11, t));
    double ring = lip * bell((dist - radius) / (12 + 6 * height));
    double cavity = 48 * ramp(0, .095, t) * ramp(.275, .097, t);
    z += ring - cavity * ramp(radius, radius - 25, dist);
    double jet = ramp(.175, .34, t) * ramp(.63, .35, t);
    z += 40 * jet * bell(r / (39 + 12 * jet));
    z -= 20 * bell((t - .771) / .042) * bell(second / 19);
    z += 13 * bell((t - .845) / .066) * bell(second / 18);
    if (t > .28 && t < 1.24)
      for (auto &d : drops) {
        double age = t - d.land;
        if (age < 0 || age > .36)
          continue;
        double R = d.dist + d.radial * (d.land - d.birth);
        double q = sq(x - R * cos(d.angle)) + sq(y - R * sin(d.angle));
        if (q > sq(age * 220 + 30))
          continue;
        z += wave(sqrt(q), age, 220, d.radius * .45);
      }
    z += .19 * sin(.18 * x + .39 * y + t * 21) * sin(.28 * y - t * 13) *
         min(1., abs(z) * .12);
    double spread = ring * (.46 + .08 * cos(4 * a)) + jet * 1.7 * bell(r / 40);
    return V{x + spread * cos(a), y + spread * sin(a),
             z * edge * ramp(1.48, 1.08, t)};
  });
}
void droplet(V center, double radius, double elongation, double tilt,
             double wiggle) {
  surface(36, 26, 3, [&](double u, double a) {
    double phase = .001 + (M_PI - .002) * u;
    double z = radius * elongation * cos(phase);
    double r =
        radius * sin(phase) * (1 + wiggle * cos(phase)) / sqrt(elongation);
    return center + V{r * cos(a) * cos(tilt) + z * sin(tilt), r * sin(a),
                      z * cos(tilt) - r * cos(a) * sin(tilt)};
  });
}
void rebound(double t) {
  // Surface tension draws a narrow neck between the rising column and
  // the falling fluid. It breaks near the apex, never dissolving in place.
  double lift = ramp(.198, .386, t) * ramp(.6, .39, t);
  double top = heightAt(t) * ramp(.198, .25, t);
  double pinch = ramp(.342, .4, t);
  if (t > .198 && t < .60) {
    double length = (1 - pinch) * top + pinch * (154 * ramp(.60, .391, t));
    surface(84, 84, 2, [&](double u, double a) {
      double q = 1 - u;
      double z = length * q;
      double r = (9 + 15 * sq(u) + 47 * pow(u, 7)) * (.48 + .52 * lift);
      r *= 1 + .09 * sin(3 * a + q * 7 + 14 * t) +
           .07 * sin(8 * a + q * 9 - 11 * t) + .16 * sin(q * 16 - 27 * t);
      r *= 1 - .64 * pinch * bell((q - .93) / .09);
      r *= sqrt(max(.00001, 1 - pow(q, 34)));
      return V{r * cos(a) + z * .059, r * sin(a) + z * .024, z - 3};
    });
  }
  if (t > .24 && t < .80) {
    double R = 19.5 * ramp(.218, .381, t);
    droplet(path(t), R, 1.08 + .21 * bell((t - .39) / .048) + .1 * sin(47 * t),
            .05 + .19 * sin(18 * t), .09 * cos(23 * t));
  }
  if (t > .389 && t < .79) {
    double z = 147 + 464 * (t - .389) - gravity * .5 * sq(t - .389);
    droplet({9 - 72 * (t - .389), 4, z}, 6 * ramp(.389, .43, t), 1.18, .12,
            .12);
  }
}
void crownDrops(double t) {
  for (auto &d : drops) {
    if (t < d.birth || t > d.land)
      continue;
    double age = t - d.birth, dt = d.land - d.birth;
    double z = (dt - age) * (d.tip / dt + gravity * .5 * age);
    double r = d.dist + age * d.radial;
    droplet({r * cos(d.angle), r * sin(d.angle), z},
            d.radius * ramp(0, .024, age),
            1 + .72 * exp(-21 * age) + .11 * sin(44 * age),
            cos(d.angle) * (.37 - sat(age / dt) * .88), .12 * sin(40 * age));
  }
}

double shadeMask(V p) {
  V s = sun(p);
  int x = s.x, y = s.y;
  if (x < 6 || y < 6 || x >= S - 6 || y >= S - 6)
    return 1;
  double shade = 0;
  for (int j = -4; j <= 4; j += 2)
    for (int i = -4; i <= 4; i += 2)
      shade += ramp(4, 16, shadow[(y + j) * S + x + i] - p.z);
  return 1 - shade * .017;
}
// Studio softboxes, dark negative fill and a glancing gold bounce from
// the rim. Use the actual crema as the diffuse field at the rest level.
V shade(const Sample &s, V base) {
  const auto p = s.p;
  V n = unit(s.n);
  if (dot(n, eye) < 0)
    n = n * (-1);
  double height = p.z;
  double lean = 1 - n.z;
  double moving = sat(.178 * abs(height) + 3.9 * lean);
  double body = s.type == 1 ? ramp(1, 19, abs(height) + 16 * lean) : 1.;
  double wet = s.type == 1 ? moving * ramp(0, 2.1, abs(height) + 38 * lean) : 1;
  V refl = n * (2 * dot(n, eye)) - eye;
  double glint = sq(sq(1 - sat(dot(n, eye))));
  double gloss = pow(max(0., dot(refl, light)), 86);
  double strip = bell((refl.x + .61) / .185) * bell((refl.z - .55) / .54) *
                 ramp(0, -.32, refl.y);
  double rim = bell((refl.x - .78) / .12) * bell((refl.z - .34) / .42) *
               ramp(-.25, .25, refl.y);
  double window = bell((refl.y - .33) / .31) * bell((refl.x + .22) / .72) *
                  ramp(.5, .91, refl.z);
  double sky = ramp(-.08, .65, refl.z);
  double lightCos = dot(n, light);
  double lightness = sat(.4 + .56 * lightCos);
  double scatter = ramp(-22, 0, height);
  double occlusion = shadeMask(p);
  double foam = .5 + .24 * sin(.14 * p.x + .083 * p.z + 8 * timeSec) +
                .18 * cos(.12 * p.y + .21 * p.x) +
                .05 * sin(.56 * p.x + .14 * p.z - .3 * p.y);
  double bend = wet * (1 - body * .79);
  // Foam is carried outwards by the surge and settles after the last wave.
  double radius = sqrt(sq(p.x) + sq(p.y));
  double drift = ramp(0, .28, timeSec) * ramp(1.47, .45, timeSec) *
                 ramp(207, 80, radius) * ramp(0, 54, radius);
  V texture =
      crema(p.x - n.x * 12 * bend - (.095 * p.x + .05 * p.y) * drift,
            -sn * p.y + n.y * 9 * bend + sn * (.095 * p.y - .05 * p.x) * drift);
  V color = mix(base, texture, max(ramp(0, .35, moving), ramp(0, .15, drift)));
  V espresso = mix(black, {145, 33, 1}, lightness) * (.72 + .42 * foam);
  espresso = mix(espresso, honey, (.14 + foam * .41) * lightness * scatter);
  espresso =
      mix(espresso, {244, 115, 3}, .47 * glint + .28 * sq(max(0., -lightCos)));
  if (s.type == 3)
    espresso = mix(espresso, black, .49 * (1 - glint));
  if (s.type == 1)
    espresso = mix(espresso, texture, .43 * scatter);
  color = mix(color, espresso, body);
  color = color * ((1 + wet * (lightness - .76) * .52 * (1 - body)) *
                   occlusion * (.46 + .54 * scatter));
  double sheen = wet * sky * (.043 + glint * .39);
  color = mix(color, {255, 191, 100}, sheen);
  double hdr = wet * (.365 + .635 * body) *
               (gloss * 1.7 + sq(strip) * .94 + sq(window) * .36 +
                sq(rim) * 1.24 + glint * sky * .15);
  color = color + hot * (hdr * occlusion);
  if (s.type == 3)
    color = color + V{234, 101, 20} *
                        (.67 * bell((n.z + .38) / .24) * ramp(-.65, .42, n.x));
  return color;
}
V bean(V col, double x, double y, double depth, double t) {
  if (t > .092)
    return col;
  double size = 95 - 25 * t;
  double rad = (222 + 198 * t) * tau / 360;
  double cx = -115 * t, cy = -31 + 830 * t + 640 * t * t;
  double dx = x - cx, dy = y - cy;
  double z = -cy / cs;
  if (z > 0 && depth < z * sn) {
    double spread = 26 + z * .12;
    col = col *
          (1 - .46 * ramp(-.10, -.04, t) * bell((x - cx - .48 * z) / spread) *
                   bell((y + .22 * z) / (spread * .59)));
  }
  if (abs(dx) > 46 || abs(dy) > 47)
    return col;
  double a = (cos(rad) * dx + sin(rad) * dy) / size + .5;
  double b = (-sin(rad) * dx + cos(rad) * dy) / size + .5;
  if (a < 0 || b < 0 || a >= 1 || b >= 1)
    return col;
  auto *pix = sheet[724 + int(b * 362)][1086 + int(a * 362)];
  double dz = sqrt(max(0., sq(28) - sq(dx) - sq(dy * .78)));
  if (z * sn + dz < depth)
    return col;
  V coffee = {double(pix[0]), double(pix[1]), double(pix[2])};
  return mix(col, coffee * (1 - .31 * ramp(.002, .047, t)), pix[3] / 255.);
}
void render(double t) {
  timeSec = t;
  fill_n(shadow, S * S, 0.);
  fill(samples.begin(), samples.end(), Sample{});
  if (t > 0) {
    pool(t);
    rebound(t);
    crownDrops(t);
  }
  unsigned char out[H][W][3];
  for (int y = 0; y < H; ++y)
    for (int x = 0; x < W; ++x) {
      V col{}, base = pixel(x - OX, y - OY);
      if (sq((x - OX) / 228.) + sq((y - OY) / 129.) > 1 &&
          (y > OY || abs(x - OX) > 205))
        col = base;
      else {
        for (int j = 0; j < aa; j++)
          for (int i = 0; i < aa; i++) {
            double u = x - OX + (i + .5) / aa - .5,
                   v = y - OY + (j + .5) / aa - .5;
            const auto &s = samples[(y * aa + j) * width + x * aa + i];
            V c = base;
            if (s.type && (s.type != 1 || dot(s.p, s.p) < sq(208.) ||
                           abs(s.p.z) > .002 || s.n.z < .99999))
              c = shade(s, base);
            col = col + bean(c, u, v, s.type ? s.depth : v * cs / sn, t);
          }
        col = col * (1. / (aa * aa));
      }
      out[y][x][0] = clamp(col.x + .5, 0., 255.);
      out[y][x][1] = clamp(col.y + .5, 0., 255.);
      out[y][x][2] = clamp(col.z + .5, 0., 255.);
    }
  fwrite(out, sizeof out, 1, stdout);
}
int main(int argc, char **argv) {
  if (argc < 4 || !fread(photo, sizeof photo, 1, stdin) ||
      !fread(sheet, sizeof sheet, 1, stdin))
    return 1;
  aa = clamp(atoi(argv[1]), 1, 4);
  width = W * aa;
  height = H * aa;
  samples.resize(width * height);
  // Irregular lip break-up. Ballistic flight ends at the intersection
  // with the liquid, with a small secondary wave at each landing.
  double peaks[] = {42, 19, 73, 30, 51, 29, 79, 31, 45, 19, 54, 20, 36};
  for (int i = 0; i < 13; i++) {
    double a = (i + .13 * sin(i * 3.4) + .32) * tau / 13;
    double h = peaks[i], birth = .098 + .031 * sin(4.5 * i + .4);
    double flight = .21 + .00265 * h + .043 * sin(i * 1.18);
    drops.push_back({a, birth, birth + flight, 57 + .49 * h,
                     170 + 94 * cos(i * 2.85), 3.1 + h * .065, h});
  }
  for (int i = atoi(argv[2]); i <= atoi(argv[3]); i++)
    render(i / 60. - .1);
}
