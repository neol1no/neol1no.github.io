// The NEO hero. The word is sampled onto a grid and every lit cell becomes a
// dot with its own position and velocity. Dots start scattered over the
// whole hero and slide home on the first mouse move. Each dot is held to its
// home by a spring, so the cursor can knock dots out of place and they
// settle back. Holding the left mouse button (or a finger) blows them apart;
// letting go pulls them back together.
//
// createHero returns a function that stops it, for page swaps.

const FAM = '"Archivo Black", Impact, "Arial Black", sans-serif';

const SPRING = 0.045;        // pull towards home per frame
const DAMPING = 0.86;        // velocity kept per frame
const LOOSE_DAMPING = 0.965; // while scattered by a hold: dots coast further
const PUSH_RADIUS = 120;     // cursor reach, px
const PUSH_FORCE = 2.4;      // outward shove at the cursor
const DRAG_FORCE = 0.45;     // how much of the cursor's speed is passed on
const BLAST = 34;            // initial speed of a hold-to-scatter blast
const FORM_SWEEP = 700;      // ms for the assembly to sweep left to right
const FORM_JITTER = 350;     // ms of random delay on top

export function createHero(section) {
    const cv = section.querySelector('canvas');
    if (!cv) return () => {};
    const ctx = cv.getContext('2d');
    const touchOnly = matchMedia('(hover: none)').matches;

    let alive = true;
    let visible = true;
    let w = 0, h = 0, dpr = 1, step = 6;
    let n = 0;
    let hx, hy, x, y, vx, vy, size, delay, phase;
    let formed = false;     // assembly has been triggered
    let formAt = 0;         // when it was triggered
    let holding = false;
    let awake = true;       // false once everything has come to rest
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, inside: false, t: 0 };

    function build() {
        const keepHome = formed;
        w = cv.clientWidth || 1440;
        h = cv.clientHeight || 720;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
        step = w < 600 ? 5 : 6;
        const cols = Math.ceil(w / step);
        const rows = Math.ceil(h / step);

        const meas = document.createElement('canvas').getContext('2d');
        meas.font = '100px ' + FAM;
        const m0 = meas.measureText('NEO').width || 230;
        const fs = Math.min(100 * (cols * 0.7) / m0, rows * 0.95);
        const oc = document.createElement('canvas');
        oc.width = cols;
        oc.height = rows;
        const c = oc.getContext('2d', { willReadFrequently: true });
        c.fillStyle = '#000';
        c.fillRect(0, 0, cols, rows);
        c.fillStyle = '#fff';
        c.font = fs + 'px ' + FAM;
        c.textBaseline = 'alphabetic';
        c.fillText('NEO', cols * 0.07, rows * 0.46 + fs * 0.36);
        const data = c.getImageData(0, 0, cols, rows).data;

        const cells = [];
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const v = data[(r * cols + col) * 4] / 255;
                if (v > 0.2) cells.push(col, r, v);
            }
        }
        n = cells.length / 3;
        hx = new Float32Array(n); hy = new Float32Array(n);
        x = new Float32Array(n); y = new Float32Array(n);
        vx = new Float32Array(n); vy = new Float32Array(n);
        size = new Float32Array(n); delay = new Float32Array(n); phase = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            hx[i] = cells[i * 3] * step + step / 2;
            hy[i] = cells[i * 3 + 1] * step + step / 2;
            const v = cells[i * 3 + 2];
            size[i] = step * 0.46 * (v > 0.55 ? 1 : 0.35 + v);
            delay[i] = (hx[i] / w) * FORM_SWEEP + Math.random() * FORM_JITTER;
            phase[i] = Math.random() * Math.PI * 2;
            if (keepHome) {
                x[i] = hx[i];
                y[i] = hy[i];
            } else {
                x[i] = Math.random() * w;
                y[i] = Math.random() * h;
            }
        }
        awake = true;
    }

    function form() {
        if (formed) return;
        formed = true;
        formAt = performance.now();
        section.classList.add('is-formed');
        removeFormTriggers();
    }

    function blast() {
        for (let i = 0; i < n; i++) {
            let dx = x[i] - pointer.x;
            let dy = y[i] - pointer.y;
            const d = Math.hypot(dx, dy) || 1;
            const f = BLAST * (0.35 + Math.random() * 0.65) * Math.max(0.15, 1 - d / (w * 0.9));
            vx[i] += (dx / d) * f + (Math.random() - 0.5) * 6;
            vy[i] += (dy / d) * f + (Math.random() - 0.5) * 6;
        }
        awake = true;
    }

    function update(now) {
        const t = now - formAt;
        const pushing = pointer.inside && !holding;
        const R2 = PUSH_RADIUS * PUSH_RADIUS;
        // The cursor's speed decays when it stops, so a still cursor only nudges.
        pointer.vx *= 0.8;
        pointer.vy *= 0.8;
        let energy = 0;
        for (let i = 0; i < n; i++) {
            let ax = 0;
            let ay = 0;
            if (!formed) {
                // Waiting: drift gently where they were scattered.
                ax = Math.sin(now * 0.0007 + phase[i]) * 0.02;
                ay = Math.cos(now * 0.0006 + phase[i] * 1.3) * 0.02;
            } else if (!holding && t > delay[i]) {
                ax = (hx[i] - x[i]) * SPRING;
                ay = (hy[i] - y[i]) * SPRING;
            }
            if (pushing) {
                const dx = x[i] - pointer.x;
                const dy = y[i] - pointer.y;
                const d2 = dx * dx + dy * dy;
                if (d2 < R2 && d2 > 0.25) {
                    const d = Math.sqrt(d2);
                    const f = (1 - d / PUSH_RADIUS) ** 2;
                    ax += (dx / d) * f * PUSH_FORCE + pointer.vx * f * DRAG_FORCE;
                    ay += (dy / d) * f * PUSH_FORCE + pointer.vy * f * DRAG_FORCE;
                }
            }
            const damp = holding ? LOOSE_DAMPING : DAMPING;
            vx[i] = (vx[i] + ax) * damp;
            vy[i] = (vy[i] + ay) * damp;
            x[i] += vx[i];
            y[i] += vy[i];
            energy += Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(hx[i] - x[i]) + Math.abs(hy[i] - y[i]);
        }
        // Rest once settled at home with no cursor around.
        if (formed && !holding && !pointer.inside && t > FORM_SWEEP + FORM_JITTER && energy / Math.max(1, n) < 0.02) {
            for (let i = 0; i < n; i++) { x[i] = hx[i]; y[i] = hy[i]; vx[i] = vy[i] = 0; }
            awake = false;
        }
    }

    function draw() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#efe6ff';
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            // Dots shrink the further they are from home, so the scatter reads as dust.
            const away = Math.min(1, (Math.abs(hx[i] - x[i]) + Math.abs(hy[i] - y[i])) / 160);
            const r = size[i] * (1 - away * 0.55);
            ctx.moveTo(x[i] + r, y[i]);
            ctx.arc(x[i], y[i], r, 0, 6.2832);
        }
        ctx.fill();
        drawGlow();
    }

    // The purple glow: shrink the frame into a quarter-size canvas, blur and
    // tint it there (cheap at that size), then lay it back underneath the dots.
    const glow = document.createElement('canvas');
    const gctx = glow.getContext('2d');
    function drawGlow() {
        const gw = Math.max(1, Math.round(w / 4));
        const gh = Math.max(1, Math.round(h / 4));
        if (glow.width !== gw || glow.height !== gh) { glow.width = gw; glow.height = gh; }
        gctx.globalCompositeOperation = 'source-over';
        gctx.clearRect(0, 0, gw, gh);
        gctx.filter = 'blur(3px)';
        gctx.drawImage(cv, 0, 0, gw, gh);
        gctx.filter = 'none';
        gctx.globalCompositeOperation = 'source-in';
        gctx.fillStyle = 'rgb(160, 120, 255)';
        gctx.fillRect(0, 0, gw, gh);
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.globalAlpha = 0.9;
        ctx.drawImage(glow, 0, 0, cv.width, cv.height);
        ctx.restore();
    }

    // Physics runs in fixed 60 Hz steps, so it moves at the same speed on a
    // 144 Hz screen and on a slow laptop that only draws 30 frames a second.
    const STEP_MS = 1000 / 60;
    let last = 0;
    let carry = 0;
    function loop(now) {
        if (!alive) return;
        if (visible && (awake || !formed)) {
            carry += Math.min(100, now - (last || now));
            let steps = 0;
            while (carry >= STEP_MS && steps < 6) {
                update(now);
                carry -= STEP_MS;
                steps++;
            }
            if (steps === 6) carry = 0;
            draw();
            frames++;
        } else {
            carry = 0;
        }
        last = now;
        requestAnimationFrame(loop);
    }
    let frames = 0;
    const meter = setInterval(() => { section.dataset.fps = frames; frames = 0; }, 1000);

    // ---- input ----

    function local(e) {
        const r = cv.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function onMove(e) {
        const p = local(e);
        const now = performance.now();
        if (pointer.inside && now - pointer.t < 100) {
            pointer.vx = pointer.vx * 0.5 + (p.x - pointer.x) * 0.5;
            pointer.vy = pointer.vy * 0.5 + (p.y - pointer.y) * 0.5;
        }
        pointer.x = p.x;
        pointer.y = p.y;
        pointer.t = now;
        pointer.inside = true;
        awake = true;
    }
    function onDown(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        onMove(e);
        form();
        holding = true;
        blast();
    }
    function onUp() { holding = false; awake = true; }
    function onLeave() { pointer.inside = false; pointer.vx = pointer.vy = 0; holding = false; awake = true; }

    section.addEventListener('pointermove', onMove);
    section.addEventListener('pointerdown', onDown);
    section.addEventListener('pointerup', onUp);
    section.addEventListener('pointercancel', onLeave);
    section.addEventListener('pointerleave', onLeave);

    // Any sign of life assembles the word. Browsers fire pointermove on their
    // own while a page lays out, so only a real move of a few pixels counts.
    let firstSeen = null;
    const formNow = (e) => {
        if (e?.type === 'pointermove') {
            if (!firstSeen) { firstSeen = { x: e.clientX, y: e.clientY }; return; }
            if (Math.hypot(e.clientX - firstSeen.x, e.clientY - firstSeen.y) < 6) return;
        }
        form();
    };
    const triggers = ['pointermove', 'keydown', 'wheel', 'touchstart'];
    triggers.forEach((type) => addEventListener(type, formNow, { passive: true }));
    function removeFormTriggers() { triggers.forEach((type) => removeEventListener(type, formNow)); }
    // No mouse to move on phones, and nobody should wait forever.
    const timer = setTimeout(() => form(), touchOnly ? 700 : 8000);

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    io.observe(section);

    let resizeTimer;
    let lastW = 0;
    function onResize() {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (cv.clientWidth !== lastW) { lastW = cv.clientWidth; build(); }
        }, 120);
    }
    addEventListener('resize', onResize);

    const start = () => {
        if (!alive) return;
        lastW = cv.clientWidth;
        build();
        requestAnimationFrame(loop);
    };
    try {
        document.fonts.load('100px "Archivo Black"').then(start, start);
    } catch {
        start();
    }

    return function destroy() {
        alive = false;
        clearTimeout(timer);
        clearInterval(meter);
        clearTimeout(resizeTimer);
        removeFormTriggers();
        removeEventListener('resize', onResize);
        io.disconnect();
    };
}
