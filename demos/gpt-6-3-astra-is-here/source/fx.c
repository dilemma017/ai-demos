// fx.c - hot loops for render.py (splats, sprites, discs, dot physics). Build: gcc -O3 -march=native -ffast-math -shared -fPIC fx.c -o fx.so
// All buffers are float32 HxWx3 (RGB), row-major. Deterministic (no RNG here).
#include <math.h>
#include <stdlib.h>
#include <string.h>

static inline void addpx(float *b, int W, int H, int x, int y, float w, const float *c) {
    if ((unsigned)x >= (unsigned)W || (unsigned)y >= (unsigned)H) return;
    float *p = b + ((size_t)y * W + x) * 3; p[0] += w * c[0]; p[1] += w * c[1]; p[2] += w * c[2];
}

// additive bilinear point splat (sub-pixel), colour = rgb[i*3..]
void splat_bilinear(float *b, int W, int H, int n, const float *x, const float *y, const float *rgb) {
    for (int i = 0; i < n; i++) {
        float fx = x[i] - 0.5f, fy = y[i] - 0.5f; if (fx < -2 || fy < -2 || fx > W + 1 || fy > H + 1) continue;
        int ix = (int)floorf(fx), iy = (int)floorf(fy); float ax = fx - ix, ay = fy - iy; const float *c = rgb + 3 * i;
        addpx(b, W, H, ix, iy, (1 - ax) * (1 - ay), c); addpx(b, W, H, ix + 1, iy, ax * (1 - ay), c);
        addpx(b, W, H, ix, iy + 1, (1 - ax) * ay, c); addpx(b, W, H, ix + 1, iy + 1, ax * ay, c);
    }
}

// additive gaussian splat, peak value = rgb (not area-normalised)
void splat_gauss(float *b, int W, int H, int n, const float *x, const float *y, const float *sig, const float *rgb) {
    for (int i = 0; i < n; i++) {
        float s = sig[i]; if (s < 0.3f) s = 0.3f; int R = (int)ceilf(3.f * s); float k = -0.5f / (s * s); const float *c = rgb + 3 * i;
        int x0 = (int)floorf(x[i]) - R, x1 = (int)floorf(x[i]) + R, y0 = (int)floorf(y[i]) - R, y1 = (int)floorf(y[i]) + R;
        if (x1 < 0 || y1 < 0 || x0 >= W || y0 >= H) continue;
        if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= W) x1 = W - 1; if (y1 >= H) y1 = H - 1;
        for (int yy = y0; yy <= y1; yy++) { float dy = yy + 0.5f - y[i]; float *row = b + (size_t)yy * W * 3;
            for (int xx = x0; xx <= x1; xx++) { float dx = xx + 0.5f - x[i]; float w = expf((dx * dx + dy * dy) * k); if (w < 1e-3f) continue;
                float *p = row + xx * 3; p[0] += w * c[0]; p[1] += w * c[1]; p[2] += w * c[2]; } }
    }
}

// anti-aliased discs composited "over" (alpha = rgba[i*4+3]); edge = analytic coverage over 1 px
void splat_disc(float *b, int W, int H, int n, const float *x, const float *y, const float *r, const float *rgba) {
    for (int i = 0; i < n; i++) {
        float rr = r[i]; if (rr <= 0.05f) continue; const float *c = rgba + 4 * i; float a = c[3]; if (a <= 0) continue;
        int x0 = (int)floorf(x[i] - rr - 1), x1 = (int)ceilf(x[i] + rr + 1), y0 = (int)floorf(y[i] - rr - 1), y1 = (int)ceilf(y[i] + rr + 1);
        if (x1 < 0 || y1 < 0 || x0 >= W || y0 >= H) continue;
        if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= W) x1 = W - 1; if (y1 >= H) y1 = H - 1;
        float sub = rr < 1.f ? rr : 1.f; // tiny discs fade instead of shrinking below a pixel
        for (int yy = y0; yy <= y1; yy++) { float dy = yy + 0.5f - y[i]; float *row = b + (size_t)yy * W * 3;
            for (int xx = x0; xx <= x1; xx++) { float dx = xx + 0.5f - x[i]; float d = sqrtf(dx * dx + dy * dy);
                float cov = rr + 0.5f - d; if (cov <= 0) continue; if (cov > 1) cov = 1; cov *= a * sub;
                float *p = row + xx * 3; p[0] += (c[0] - p[0]) * cov; p[1] += (c[1] - p[1]) * cov; p[2] += (c[2] - p[2]) * cov; } }
    }
}

// single-channel coverage discs (max-combined) for masks / shadows
void disc_mask(float *m, int W, int H, int n, const float *x, const float *y, const float *r, const float *a) {
    for (int i = 0; i < n; i++) {
        float rr = r[i]; if (rr <= 0.05f) continue;
        int x0 = (int)floorf(x[i] - rr - 1), x1 = (int)ceilf(x[i] + rr + 1), y0 = (int)floorf(y[i] - rr - 1), y1 = (int)ceilf(y[i] + rr + 1);
        if (x1 < 0 || y1 < 0 || x0 >= W || y0 >= H) continue;
        if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= W) x1 = W - 1; if (y1 >= H) y1 = H - 1;
        for (int yy = y0; yy <= y1; yy++) { float dy = yy + 0.5f - y[i];
            for (int xx = x0; xx <= x1; xx++) { float dx = xx + 0.5f - x[i]; float cov = rr + 0.5f - sqrtf(dx * dx + dy * dy);
                if (cov <= 0) continue; if (cov > 1) cov = 1; cov *= a[i]; float *p = m + (size_t)yy * W + xx; if (cov > *p) *p = cov; } }
    }
}

// additive sprite (single channel, sw x sh, centre at sprite middle), bilinear sampled at scale & sub-pixel position
void add_sprite(float *b, int W, int H, const float *sp, int sw, int sh, float cx, float cy, float scale, float r, float g, float bl) {
    if (scale <= 1e-4f) return; float hw = sw * 0.5f * scale, hh = sh * 0.5f * scale;
    int x0 = (int)floorf(cx - hw), x1 = (int)ceilf(cx + hw), y0 = (int)floorf(cy - hh), y1 = (int)ceilf(cy + hh);
    if (x1 < 0 || y1 < 0 || x0 >= W || y0 >= H) return;
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= W) x1 = W - 1; if (y1 >= H) y1 = H - 1;
    float inv = 1.f / scale;
    for (int yy = y0; yy <= y1; yy++) { float sy = (yy + 0.5f - cy) * inv + sh * 0.5f - 0.5f; int iy = (int)floorf(sy); float ay = sy - iy;
        if (iy < -1 || iy >= sh) continue; float *row = b + (size_t)yy * W * 3;
        for (int xx = x0; xx <= x1; xx++) { float sx = (xx + 0.5f - cx) * inv + sw * 0.5f - 0.5f; int ix = (int)floorf(sx); float ax = sx - ix;
            if (ix < -1 || ix >= sw) continue;
            float v00 = (ix >= 0 && iy >= 0) ? sp[iy * sw + ix] : 0, v10 = (ix + 1 < sw && iy >= 0) ? sp[iy * sw + ix + 1] : 0;
            float v01 = (ix >= 0 && iy + 1 < sh) ? sp[(iy + 1) * sw + ix] : 0, v11 = (ix + 1 < sw && iy + 1 < sh) ? sp[(iy + 1) * sw + ix + 1] : 0;
            float v = (v00 * (1 - ax) + v10 * ax) * (1 - ay) + (v01 * (1 - ax) + v11 * ax) * ay; if (v <= 1e-5f) continue;
            float *p = row + xx * 3; p[0] += v * r; p[1] += v * g; p[2] += v * bl; } }
}

// ---------------- shared dot physics (fixed step, circle-circle with spatial hash, circular floor) ----------------
// floor: dots must stay OUTSIDE the circle (fcx,fcy,fR) (planet). A flat floor = huge circle.
// out: pos[(step)*n*2] for every step; inactive (not yet spawned) dots keep their spawn position.
// impacts: up to maxImp records (t, x, y, speed) for normal impacts above vthr. returns count.
int sim_dots(int n, float *x, float *y, float *vx, float *vy, const float *spawn_t, const float *rad,
             int steps, float dt, float t0, float g, float e, float fcx, float fcy, float fR, float wallL, float wallR,
             float *pos, float *imp, int maxImp, float vthr) {
    float cell = 0; for (int i = 0; i < n; i++) if (2 * rad[i] > cell) cell = 2 * rad[i];
    int GW = 512, GH = 512; int *head = malloc(sizeof(int) * GW * GH), *next = malloc(sizeof(int) * n);
    float *lastImp = calloc(n, sizeof(float)); int ni = 0;
    for (int i = 0; i < n; i++) lastImp[i] = -1;
    for (int s = 0; s < steps; s++) {
        float t = t0 + s * dt;
        for (int i = 0; i < n; i++) if (t >= spawn_t[i]) { vy[i] += g * dt; x[i] += vx[i] * dt; y[i] += vy[i] * dt; }
        for (int it = 0; it < 4; it++) {
            for (int k = 0; k < GW * GH; k++) head[k] = -1;
            for (int i = 0; i < n; i++) { if (t < spawn_t[i]) continue; int cx = ((int)floorf(x[i] / cell) % GW + GW) % GW, cy = ((int)floorf((y[i] + 4096) / cell) % GH + GH) % GH;
                next[i] = head[cy * GW + cx]; head[cy * GW + cx] = i; }
            for (int i = 0; i < n; i++) { if (t < spawn_t[i]) continue;
                int cx = (int)floorf(x[i] / cell), cy = (int)floorf((y[i] + 4096) / cell);
                for (int oy = -1; oy <= 1; oy++) for (int ox = -1; ox <= 1; ox++) {
                    int hx = ((cx + ox) % GW + GW) % GW, hy = ((cy + oy) % GH + GH) % GH;
                    for (int j = head[hy * GW + hx]; j >= 0; j = next[j]) { if (j <= i) continue;
                        float dx = x[j] - x[i], dy = y[j] - y[i], rr = rad[i] + rad[j], d2 = dx * dx + dy * dy;
                        if (d2 >= rr * rr || d2 < 1e-8f) continue; float d = sqrtf(d2), nx = dx / d, ny = dy / d, pen = rr - d;
                        x[i] -= nx * pen * 0.5f; y[i] -= ny * pen * 0.5f; x[j] += nx * pen * 0.5f; y[j] += ny * pen * 0.5f;
                        float rvx = vx[j] - vx[i], rvy = vy[j] - vy[i], vn = rvx * nx + rvy * ny;
                        if (vn < 0) { float jn = -(1 + e) * vn * 0.5f; vx[i] -= jn * nx; vy[i] -= jn * ny; vx[j] += jn * nx; vy[j] += jn * ny;
                            float tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, jt = vt * 0.15f; vx[i] += jt * tx; vy[i] += jt * ty; vx[j] -= jt * tx; vy[j] -= jt * ty;
                            if (it == 0 && -vn > vthr && ni < maxImp && t - lastImp[i] > 0.05f) { imp[ni * 4] = t; imp[ni * 4 + 1] = (x[i] + x[j]) * .5f; imp[ni * 4 + 2] = (y[i] + y[j]) * .5f; imp[ni * 4 + 3] = -vn; ni++; lastImp[i] = t; } }
                    } }
                // floor (outside circle)
                float dx = x[i] - fcx, dy = y[i] - fcy, d = sqrtf(dx * dx + dy * dy), rr = fR + rad[i];
                if (d < rr) { float nx = dx / d, ny = dy / d; x[i] = fcx + nx * rr; y[i] = fcy + ny * rr; float vn = vx[i] * nx + vy[i] * ny;
                    if (vn < 0) { if (it == 0 && -vn > vthr && ni < maxImp && t - lastImp[i] > 0.05f) { imp[ni * 4] = t; imp[ni * 4 + 1] = x[i]; imp[ni * 4 + 2] = y[i]; imp[ni * 4 + 3] = -vn; ni++; lastImp[i] = t; }
                        float bounce = (-vn > 120.f) ? e : 0.f; vx[i] -= (1 + bounce) * vn * nx; vy[i] -= (1 + bounce) * vn * ny;
                        float tx = -ny, ty = nx, vt = vx[i] * tx + vy[i] * ty; float keep = 0.80f; vx[i] -= (1 - keep) * vt * tx; vy[i] -= (1 - keep) * vt * ty; } }
                if (x[i] < wallL + rad[i]) { x[i] = wallL + rad[i]; if (vx[i] < 0) vx[i] = -vx[i] * e; }
                if (x[i] > wallR - rad[i]) { x[i] = wallR - rad[i]; if (vx[i] > 0) vx[i] = -vx[i] * e; }
            }
        }
        // rolling resistance: slow contacts settle into a mound instead of rolling off the convex limb
        for (int i = 0; i < n; i++) { if (t < spawn_t[i]) continue; float dx = x[i] - fcx, dy = y[i] - fcy; float d = sqrtf(dx * dx + dy * dy);
            if (d < fR + rad[i] * 3.5f) { float sp = sqrtf(vx[i] * vx[i] + vy[i] * vy[i]); float k = sp < 60 ? 0.80f : 0.985f; vx[i] *= k; vy[i] *= (vy[i] > 0 ? k : 1); } }
        float *o = pos + (size_t)s * n * 2; for (int i = 0; i < n; i++) { o[2 * i] = x[i]; o[2 * i + 1] = y[i]; }
    }
    free(head); free(next); free(lastImp); return ni;
}
