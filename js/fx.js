// The modules that draw over the page. One fixed canvas, and the loop only
// runs while a module needs it.

const canvas = document.createElement('canvas');
canvas.id = 'fx';
canvas.setAttribute('aria-hidden', 'true');
const ctx = canvas.getContext('2d');

const state = { esp: false, tracers: false, trails: false };
const trail = [];
let raf = 0;
let scale = 1;

function resize() {
    scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
}

function accent() {
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#b9a7ff';
}

function label(target) {
    return target.dataset.esp || target.textContent.trim().split('\n')[0].slice(0, 26);
}

function drawEsp(color) {
    const centerX = innerWidth / 2;
    const centerY = innerHeight / 2;
    ctx.lineWidth = 1;
    ctx.font = '13px "Pixelify Sans", monospace';
    ctx.textBaseline = 'alphabetic';

    document.querySelectorAll('main [data-esp], main h1, main h2').forEach((target) => {
        const rect = target.getBoundingClientRect();
        if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) return;

        const x = Math.round(rect.left) - 4.5;
        const y = Math.round(rect.top) - 4.5;
        const w = Math.round(rect.width) + 9;
        const h = Math.round(rect.height) + 9;
        const midX = x + w / 2;
        const distance = Math.hypot(midX - centerX, y + h / 2 - centerY) / 12;

        ctx.strokeStyle = 'rgba(10, 8, 24, .7)';
        ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
        ctx.strokeStyle = color;
        ctx.strokeRect(x, y, w, h);

        // Health bar: how far down the viewport the target sits.
        const health = 1 - Math.min(1, Math.max(0, rect.top / innerHeight));
        ctx.fillStyle = 'rgba(10, 8, 24, .7)';
        ctx.fillRect(x - 6, y, 3, h);
        ctx.fillStyle = '#7dff9b';
        ctx.fillRect(x - 6, y + h * (1 - health), 3, h * health);

        const name = label(target);
        ctx.fillStyle = 'rgba(10, 8, 24, .8)';
        const nameWidth = ctx.measureText(name).width;
        ctx.fillRect(x, y - 18, nameWidth + 8, 16);
        ctx.fillStyle = '#fff';
        ctx.fillText(name, x + 4, y - 6);

        ctx.fillStyle = color;
        ctx.fillText(`${distance.toFixed(1)}m`, x + 2, y + h + 14);

        if (state.tracers) {
            ctx.strokeStyle = color;
            ctx.globalAlpha = 0.55;
            ctx.beginPath();
            ctx.moveTo(centerX, innerHeight);
            ctx.lineTo(midX, y + h);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    });
}

function drawTrail(color) {
    ctx.fillStyle = color;
    for (let i = trail.length - 1; i >= 0; i--) {
        const dot = trail[i];
        dot.life -= 0.022;
        dot.y += dot.fall;
        if (dot.life <= 0) {
            trail.splice(i, 1);
            continue;
        }
        const size = Math.ceil(dot.life * 3) * 2;
        ctx.globalAlpha = dot.life;
        ctx.fillRect(Math.round(dot.x / 2) * 2, Math.round(dot.y / 2) * 2, size, size);
    }
    ctx.globalAlpha = 1;
}

function frame() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const color = accent();
    if (state.esp) drawEsp(color);
    if (state.trails) drawTrail(color);
    const running = state.esp || (state.trails && trail.length);
    raf = running ? requestAnimationFrame(frame) : 0;
}

function wake() {
    canvas.hidden = !(state.esp || state.trails);
    if (!canvas.hidden && !canvas.isConnected) {
        document.body.append(canvas);
        resize();
    }
    if (!raf) raf = requestAnimationFrame(frame);
}

addEventListener('resize', () => {
    if (canvas.isConnected) resize();
});

addEventListener('pointermove', (event) => {
    if (!state.trails || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    trail.push({ x: event.clientX, y: event.clientY, life: 1, fall: Math.random() * 0.5 + 0.1 });
    if (trail.length > 90) trail.shift();
    wake();
}, { passive: true });

export function setFx(name, on) {
    state[name] = on;
    wake();
}
