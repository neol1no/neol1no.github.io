// The NEO hero: the word is sampled onto a grid and drawn as dots. On load
// the dots resolve out of noise; dragging left/right scrambles them again,
// and the pointer pushes nearby dots away.

export function createHero(section) {
    const cv = section.querySelector('canvas');
    if (!cv) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const FAM = '"Archivo Black", Impact, "Arial Black", sans-serif';

    let g = null;
    let prog = 0;
    let introDone = false;
    let drag = false;
    let ptx = -9999, pty = -9999, px = -9999, py = -9999;
    let dirty = true;
    let t0 = 0;
    let W = 0;

    function setup() {
        const w = cv.clientWidth || 1440;
        const h = cv.clientHeight || 720;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
        const step = w < 600 ? 5 : 6;
        const cols = Math.ceil(w / step);
        const rows = Math.ceil(h / step);
        const meas = document.createElement('canvas').getContext('2d');
        meas.font = '100px ' + FAM;
        const m0 = meas.measureText('NEO').width || 230;
        // Fit by width, but never taller than the box allows.
        const fs = Math.min(100 * (cols * 0.7) / m0, rows * 0.95);
        const bx = cols * 0.07;
        const by = rows * 0.46 + fs * 0.36;
        const mk = (blur) => {
            const oc = document.createElement('canvas');
            oc.width = cols;
            oc.height = rows;
            const c = oc.getContext('2d');
            c.fillStyle = '#000';
            c.fillRect(0, 0, cols, rows);
            if (blur) c.filter = 'blur(' + blur + 'px)';
            c.fillStyle = '#fff';
            c.font = fs + 'px ' + FAM;
            c.textBaseline = 'alphabetic';
            c.fillText('NEO', bx, by);
            const d = c.getImageData(0, 0, cols, rows).data;
            const a = new Float32Array(cols * rows);
            for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
            return a;
        };
        g = { w, h, dpr, step, cols, rows, sharp: mk(0), blur: mk(4) };
        dirty = true;
        if (reduce) { prog = 1; introDone = true; draw(0); }
    }

    function draw(now) {
        if (!g) return;
        const ctx = cv.getContext('2d');
        const { w, h, dpr, step, cols, rows, sharp, blur } = g;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#efe6ff';
        ctx.beginPath();
        const p = prog;
        const k = Math.floor(now / 140);
        const R = 120;
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const i = r * cols + c;
                const s = sharp[i];
                const b = blur[i];
                if (s < 0.03 && b < 0.03) continue;
                const cx = c * step + step / 2;
                const cy = r * step + step / 2;
                const rad = Math.hypot(cx - w * 0.3, cy - h * 0.5) / w;
                let q = p * 1.6 - rad * 0.7;
                q = q < 0 ? 0 : q > 1 ? 1 : q;
                q = q * q * (3 - 2 * q);
                const t = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
                const rnd = t - Math.floor(t);
                const vn = b * (0.3 + 0.9 * rnd);
                let v = vn + (s - vn) * q;
                if (v < 0.04) continue;
                if (v > 1) v = 1;
                let x = cx;
                let y = cy;
                if (px > -999) {
                    const dx = cx - px;
                    const dy = cy - py;
                    const d = Math.hypot(dx, dy);
                    if (d < R && d > 0.5) {
                        const f = (1 - d / R) * (1 - d / R);
                        x += dx / d * f * 22;
                        y += dy / d * f * 22;
                    }
                }
                const vv = q > 0.98 ? (v > 0.55 ? 1 : v * 0.9) : v;
                const rr = step * 0.46 * (0.22 + 0.78 * vv);
                ctx.moveTo(x + rr, y);
                ctx.arc(x, y, rr, 0, 6.2832);
            }
        }
        ctx.fill();
    }

    let visible = true;
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(section);

    function loop() {
        const now = Date.now();
        if (g && visible) {
            if (!introDone) {
                prog = Math.min(1, Math.max(0, (now - t0 - 400) / 3400));
                if (prog >= 1) introDone = true;
                dirty = true;
            } else if (drag && ptx > -999) {
                prog = Math.min(1, Math.max(0, ptx / (W || g.w)));
                dirty = true;
            } else if (prog < 0.999) {
                prog += (1 - prog) * 0.07;
                dirty = true;
            }
            if (ptx > -999) {
                px += (ptx - px) * 0.22;
                py += (pty - py) * 0.22;
                dirty = true;
            }
            if (dirty && !(reduce && introDone && ptx < -999)) {
                draw(now);
                dirty = false;
            }
        }
        requestAnimationFrame(loop);
    }

    function move(e) {
        const r = cv.getBoundingClientRect();
        ptx = e.clientX - r.left;
        pty = e.clientY - r.top;
        if (px < -999) { px = ptx; py = pty; }
        W = r.width;
    }
    function up() { drag = false; ptx = pty = px = py = -9999; }

    section.addEventListener('pointerdown', (e) => { drag = true; move(e); });
    section.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || drag) move(e); });
    section.addEventListener('pointerup', up);
    section.addEventListener('pointerleave', up);
    section.addEventListener('pointercancel', up);

    let resizeTimer;
    let lastW = 0;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (cv.clientWidth !== lastW) { lastW = cv.clientWidth; setup(); }
        }, 120);
    });

    const go = () => { lastW = cv.clientWidth; setup(); t0 = Date.now(); loop(); };
    try {
        document.fonts.load('100px "Archivo Black"').then(go, go);
    } catch {
        go();
    }
}
