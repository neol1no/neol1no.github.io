// The pixel sky behind the top of every page. Each layer is a tiny canvas
// scaled up with image-rendering: pixelated, so after the first draw it is
// just compositor work.

import { SKY_HUE } from './data.js';

const SKY = ['#14102c', '#1b1439', '#261a4c', '#35205f', '#4c2873', '#6f2f83', '#a03c86', '#d65a7f', '#ff9478'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const SKY_RGB = SKY.map(rgb);

const seeded = (seed) => () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
};

function makeCanvas(parent, className, w, h) {
    const canvas = document.createElement('canvas');
    canvas.className = className;
    canvas.width = w;
    canvas.height = h;
    canvas.setAttribute('aria-hidden', 'true');
    parent.append(canvas);
    return canvas.getContext('2d');
}

function drawSky(ctx, w, h) {
    const image = ctx.createImageData(w, h);
    const steps = SKY_RGB.length - 1;
    for (let y = 0; y < h; y++) {
        // Bias the ramp so the warm colours only live close to the horizon.
        const t = Math.pow(y / (h - 1), 2.1) * steps;
        for (let x = 0; x < w; x++) {
            const threshold = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
            const band = Math.min(steps, Math.floor(t) + (t % 1 > threshold ? 1 : 0));
            const c = SKY_RGB[band];
            const i = (y * w + x) * 4;
            image.data[i] = c[0];
            image.data[i + 1] = c[1];
            image.data[i + 2] = c[2];
            image.data[i + 3] = 255;
        }
    }
    ctx.putImageData(image, 0, 0);

    const random = seeded(7);
    const stars = Math.round((w * h) / 520);
    for (let i = 0; i < stars; i++) {
        const x = Math.floor(random() * w);
        const y = Math.floor(Math.pow(random(), 1.5) * h * 0.62);
        const bright = random();
        ctx.fillStyle = bright > 0.86 ? '#fff' : bright > 0.5 ? '#c9bfff' : '#7a6bb8';
        ctx.fillRect(x, y, 1, 1);
        if (bright > 0.97) {
            ctx.globalAlpha = 0.5;
            ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillRect(x, y - 1, 1, 3);
            ctx.globalAlpha = 1;
        }
    }
}

// The Lunar crescent, shaded the way the logo is: white on the bright rim,
// falling off through lilac into violet.
function drawMoon(ctx, size) {
    const c = size / 2;
    const r = size * 0.34;
    const bite = { x: c + r * 0.5, y: c - r * 0.3, r: r * 0.86 };
    const ramp = ['#ffffff', '#e8e2ff', '#c3b6f5', '#8f7bd8', '#5c4aa8'];
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const threshold = BAYER[(y % 4) * 4 + (x % 4)] / 16;
            const d = Math.hypot(x - c, y - c);
            const inBite = Math.hypot(x - bite.x, y - bite.y) < bite.r;
            if (d < r && !inBite) {
                const light = (d / r) * 0.45 + ((x - c + y - c) / (r * 2) + 0.5) * 0.75;
                const index = Math.min(ramp.length - 1, Math.floor(light * ramp.length + threshold - 0.3));
                ctx.fillStyle = ramp[Math.max(0, index)];
                ctx.fillRect(x, y, 1, 1);
            } else if (d >= r) {
                const glow = 1 - (d - r) / (size / 2 - r);
                if (glow > 0 && glow * glow * 0.42 > threshold + 0.03) {
                    ctx.fillStyle = 'rgba(200, 186, 255, 0.28)';
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        }
    }
}

function drawClouds(ctx, w, h, seed) {
    const random = seeded(seed);
    const block = 6;
    ctx.fillStyle = '#fff';
    const columns = Math.ceil(w / block);
    const rows = Math.ceil(h / block);
    for (let i = 0; i < columns / 5; i++) {
        const x = Math.floor(random() * columns);
        const y = Math.floor(random() * rows);
        const length = 3 + Math.floor(random() * 9);
        for (let n = 0; n < length; n++) {
            const bump = random() > 0.6 ? 1 : 0;
            ctx.fillRect(((x + n) % columns) * block, (y - bump) * block, block, block * (1 + bump));
        }
    }
}

function heights(columns, seed, base, range) {
    const random = seeded(seed);
    const anchors = Array.from({ length: Math.ceil(columns / 9) + 2 }, () => random());
    return Array.from({ length: columns }, (_, x) => {
        const p = x / 9;
        const i = Math.floor(p);
        const f = p - i;
        const mix = f * f * (3 - 2 * f);
        const noise = anchors[i] * (1 - mix) + anchors[i + 1] * mix;
        return base + Math.round(noise * range);
    });
}

function drawTerrain(ctx, w, h, { seed, block, base, range, fill, edge, shade, trees }) {
    const columns = Math.ceil(w / block);
    const rows = heights(columns, seed, base, range);
    const random = seeded(seed + 1);

    rows.forEach((top, column) => {
        const x = column * block;
        const y = h - top * block;
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, block, h - y);
        if (edge) {
            ctx.fillStyle = edge;
            ctx.fillRect(x, y, block, Math.max(1, block / 2));
        }
        if (shade) {
            ctx.fillStyle = shade;
            for (let n = 2; n < top; n++) {
                if (random() > 0.72) ctx.fillRect(x, y + n * block, block, block);
            }
        }
    });

    if (!trees) return;
    for (let column = 4; column < columns - 4; column += 7 + Math.floor(random() * 15)) {
        const y = h - rows[column] * block;
        const trunk = 3 + Math.floor(random() * 2);
        ctx.fillStyle = fill;
        ctx.fillRect(column * block, y - trunk * block, block, trunk * block);
        ctx.fillRect((column - 2) * block, y - (trunk + 2) * block, block * 5, block * 2);
        ctx.fillRect((column - 1) * block, y - (trunk + 3) * block, block * 3, block);
    }
}

export function createWorld(root) {
    const parallax = { moon: null, far: null, near: null };
    let lastSize = '';
    let pixel = 4;

    function draw() {
        const width = root.clientWidth;
        const height = root.clientHeight;
        const size = `${width}x${height}x${document.body.dataset.page}`;
        if (!width || !height || size === lastSize) return;
        lastSize = size;

        pixel = width < 600 ? 3 : width < 1400 ? 4 : 5;
        const w = Math.ceil(width / pixel);
        const h = Math.ceil(height / pixel);
        root.style.setProperty('--pixel', `${pixel}px`);
        root.replaceChildren();

        drawSky(makeCanvas(root, 'world-sky', w, h), w, h);

        // Sized here rather than in CSS so one moon pixel is exactly one world pixel.
        const onProject = document.body.dataset.page === 'project';
        const narrow = width <= 760;
        const moonWidth = onProject ? (narrow ? 390 : 520)
            : narrow ? Math.min(270, height * 0.36)
            : Math.min(Math.max(width * 0.37, 450), height * 0.9, 800);
        const moonSize = Math.round(moonWidth / pixel);
        const moon = makeCanvas(root, 'world-moon', moonSize, moonSize);
        moon.canvas.style.width = moon.canvas.style.height = `${moonSize * pixel}px`;
        drawMoon(moon, moonSize);
        parallax.moon = moon.canvas;

        const cloudHeight = Math.round(h * 0.34);
        const clouds = makeCanvas(root, 'world-clouds', w * 2, cloudHeight);
        drawClouds(clouds, w * 2, cloudHeight, 11);

        const groundHeight = Math.round(h * 0.42);
        const far = makeCanvas(root, 'world-far', w, groundHeight);
        drawTerrain(far, w, groundHeight, {
            seed: 3, block: 3, base: 7, range: 9, fill: '#3b2470', edge: '#4c2f88', trees: true,
        });
        parallax.far = far.canvas;

        const near = makeCanvas(root, 'world-near', w, groundHeight);
        drawTerrain(near, w, groundHeight, {
            seed: 21, block: 3, base: 3, range: 6, fill: '#14102c', edge: '#2c1f5c', shade: '#1a1436',
        });
        parallax.near = near.canvas;
        apply();
    }

    const target = { x: 0, y: 0 };
    const eased = { x: 0, y: 0 };
    let raf = 0;
    let scroll = 0;

    function apply() {
        const { moon, far } = parallax;
        if (!moon) return;
        moon.style.transform = `translate3d(${eased.x * -14}px, ${scroll * 0.42 + eased.y * -10}px, 0)`;
        far.style.transform = `translate3d(${eased.x * -6}px, ${scroll * 0.1}px, 0)`;
    }

    function tick() {
        eased.x += (target.x - eased.x) * 0.08;
        eased.y += (target.y - eased.y) * 0.08;
        apply();
        const settled = Math.abs(target.x - eased.x) + Math.abs(target.y - eased.y) < 0.002;
        raf = settled ? 0 : requestAnimationFrame(tick);
    }

    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

    addEventListener('pointermove', (event) => {
        if (calm.matches || !finePointer.matches || scrollY > innerHeight) return;
        target.x = event.clientX / innerWidth - 0.5;
        target.y = event.clientY / innerHeight - 0.5;
        if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });

    addEventListener('scroll', () => {
        if (calm.matches || scrollY > innerHeight * 1.2) return;
        scroll = scrollY;
        apply();
    }, { passive: true });

    let resizeTimer = 0;
    addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(draw, 160);
    });

    return {
        draw,
        setHue(hue) {
            root.style.setProperty('--tint', hue === SKY_HUE ? 'none' : `hue-rotate(${hue - SKY_HUE}deg)`);
        },
    };
}
