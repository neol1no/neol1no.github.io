// Everything the pages share: the cursor dot field, the mobile menu, the
// clock, Discord presence, the music player, the project lists, the
// lightbox and the "next project" link. Each part only runs when its markup
// is on the page.

import { projects, stack, links } from './data.js';
import { createMusic } from './music.js';
import { createHero } from './hero.js';

const root = new URL('../', import.meta.url);
const asset = (path) => new URL(path, root).href;
const projectUrl = (slug) => asset(`projects/${slug}.html`);
const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
const pad = (n) => String(n).padStart(2, '0');
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- cursor dot field ---------- */

let pointer = null;
function placeGlow() {
    if (!pointer) return;
    document.body.style.setProperty('--mx', `${pointer.x + scrollX}px`);
    document.body.style.setProperty('--my', `${pointer.y + scrollY}px`);
}
addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer = { x: e.clientX, y: e.clientY };
    placeGlow();
}, { passive: true });
addEventListener('scroll', placeGlow, { passive: true });
document.documentElement.addEventListener('pointerleave', () => {
    pointer = null;
    document.body.style.setProperty('--mx', '-999px');
    document.body.style.setProperty('--my', '-999px');
});

/* ---------- menu ---------- */

const menuButton = $('[data-menu-btn]');
const nav = $('.nav');
if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        menuButton.setAttribute('aria-expanded', String(open));
        menuButton.textContent = open ? 'CLOSE' : 'MENU';
    });
}

/* ---------- toast ---------- */

const toast = document.createElement('div');
toast.className = 'toast';
toast.setAttribute('role', 'status');
toast.hidden = true;
document.body.append(toast);
let toastTimer;
function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2400);
}

async function copyDiscord() {
    try {
        await navigator.clipboard.writeText(links.discordName);
        say(`Copied ${links.discordName}`);
    } catch {
        say(`Discord: ${links.discordName}`);
    }
}
document.addEventListener('click', (e) => {
    if (e.target.closest('[data-copy-discord]')) copyDiscord();
});

/* ---------- clock ---------- */

const clocks = $$('[data-clock]');
if (clocks.length) {
    const format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
    const tick = () => clocks.forEach((el) => { el.textContent = format.format(new Date()); });
    tick();
    setInterval(tick, 5000);
}

/* ---------- discord presence ---------- */

const STATUS = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };

function describe(data) {
    if (data.listening_to_spotify) return `Listening to ${data.spotify.song}`;
    const activity = data.activities?.find((a) => a.type !== 4);
    if (activity) return `Playing ${activity.name}`;
    return data.activities?.find((a) => a.type === 4)?.state || 'Not currently doing anything';
}

async function loadPresence(cards) {
    try {
        const response = await fetch(`https://api.lanyard.rest/v1/users/${links.discordId}`);
        const { success, data } = await response.json();
        if (!success) throw new Error('No presence');
        const status = data.discord_status || 'offline';
        cards.forEach((card) => {
            card.dataset.status = status;
            $('[data-discord-state]', card).textContent = STATUS[status] ?? status;
            $('[data-discord-activity]', card).textContent = describe(data);
        });
    } catch {
        cards.forEach((card) => {
            $('[data-discord-state]', card).textContent = 'Status unavailable';
            $('[data-discord-activity]', card).textContent = 'Message me any time';
        });
    }
}

const presenceCards = $$('[data-discord]');
if (presenceCards.length) {
    loadPresence(presenceCards);
    setInterval(() => loadPresence(presenceCards), 60000);
}

/* ---------- music ---------- */

if ($('[data-m]')) {
    const KEY = 'neo.music';
    let settings = {};
    try { settings = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ }
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ } };
    $$('[data-m-dots]').forEach((row) => { row.innerHTML = '<span></span>'.repeat(24); });
    const music = createMusic({ asset, settings, save, say, onChange: () => {} });
    music.sync();
}

/* ---------- ticker + stack ---------- */

$$('[data-ticker]').forEach((el) => {
    const text = `${stack.map((t) => t.name).join(' / ').toUpperCase()} / `;
    el.innerHTML = `<span>${esc(text)}</span><span aria-hidden="true">${esc(text)}</span>`;
});

$$('[data-stack]').forEach((el) => {
    el.innerHTML = stack.map((t) => `<div class="tile"><small>${esc(t.group)}</small><span>${esc(t.name)}</span></div>`).join('');
});

/* ---------- project lists ---------- */

const rowHtml = (p, i) => `
    <a class="row" href="${projectUrl(p.slug)}" data-i="${i}">
        <span class="n">${pad(i + 1)}</span>
        <span class="nm"><span class="t">${esc(p.title)}</span></span>
        <span class="st">${esc(p.stack)}</span>
    </a>`;

$$('[data-work-list]').forEach((el) => {
    el.innerHTML = projects.map(rowHtml).join('') + '<div class="rows-end"></div>';
});
$$('[data-count]').forEach((el) => { el.textContent = pad(projects.length); });

const preview = $('[data-preview]');
let showPreview = () => {};
if (preview) {
    const img = $('img', preview);
    const empty = $('[data-preview-empty]', preview);
    showPreview = (i) => {
        const p = projects[i];
        img.hidden = !p.image;
        empty.hidden = Boolean(p.image);
        if (p.image) img.src = asset(p.image);
        img.alt = `${p.title} screenshot`;
        $('[data-preview-name]', preview).textContent = p.title;
        $('[data-preview-stack]', preview).textContent = p.stack;
        $('[data-preview-n]', preview).textContent = `${pad(i + 1)} / ${pad(projects.length)}`;
        $('[data-preview-blurb]', preview).textContent = p.blurb;
        $$('[data-preview-link]', preview).forEach((a) => { a.href = projectUrl(p.slug); });
        $$('.work-list .row').forEach((row) => row.classList.toggle('is-on', Number(row.dataset.i) === i));
    };
    showPreview(0);
    projects.forEach((p) => { if (p.image) new Image().src = asset(p.image); });
    const list = $('.work-list');
    const pick = (e) => {
        const row = e.target.closest('.row');
        if (row) showPreview(Number(row.dataset.i));
    };
    list.addEventListener('pointerover', pick);
    list.addEventListener('focusin', pick);
}

/* ---------- project page: crumb number + next ---------- */

const slug = location.pathname.split('/').pop().replace(/\.html$/, '');
const here = projects.findIndex((p) => p.slug === slug);
if (here >= 0) {
    $$('[data-crumb-n]').forEach((el) => { el.textContent = `${pad(here + 1)} / ${pad(projects.length)}`; });
    const next = projects[(here + 1) % projects.length];
    $$('[data-next]').forEach((el) => {
        el.className = 'next';
        el.innerHTML = `
            <a class="row" href="${projectUrl(next.slug)}">
                <span class="label">Next project</span>
                <span class="nm"><span class="t">${esc(next.title)}</span> →</span>
            </a>`;
    });
}

/* ---------- lightbox ---------- */

const shots = $$('[data-shot]');
if (shots.length) {
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Screenshot');
    box.innerHTML = `
        <div class="lightbox-bar">
            <span class="label" data-lb-count></span>
            <div>
                <button type="button" data-lb="prev" aria-label="Previous screenshot">←</button>
                <button type="button" data-lb="next" aria-label="Next screenshot">→</button>
                <button type="button" data-lb="close">CLOSE</button>
            </div>
        </div>
        <img alt="">`;
    document.body.append(box);
    const big = $('img', box);
    let index = 0;
    let opener = null;
    const show = (i) => {
        index = (i + shots.length) % shots.length;
        big.src = shots[index].currentSrc || shots[index].src;
        big.alt = shots[index].alt;
        $('[data-lb-count]', box).textContent = `${pad(index + 1)} / ${pad(shots.length)}`;
    };
    const close = () => {
        box.hidden = true;
        document.body.style.overflow = '';
        opener?.focus();
    };
    shots.forEach((shot, i) => {
        shot.tabIndex = 0;
        shot.setAttribute('role', 'button');
        const open = () => {
            opener = shot;
            show(i);
            box.hidden = false;
            document.body.style.overflow = 'hidden';
            $('[data-lb="close"]', box).focus();
        };
        shot.addEventListener('click', open);
        shot.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
        });
    });
    box.addEventListener('click', (e) => {
        const action = e.target.closest('[data-lb]')?.dataset.lb;
        if (action === 'prev') show(index - 1);
        else if (action === 'next') show(index + 1);
        else if (action === 'close' || e.target === box) close();
    });
    document.addEventListener('keydown', (e) => {
        if (box.hidden) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowLeft') show(index - 1);
        if (e.key === 'ArrowRight') show(index + 1);
    });
}

/* ---------- hero ---------- */

const hero = $('[data-hero]');
if (hero) createHero(hero);

/* ---------- page transitions ---------- */

// The browser crossfades between pages (see @view-transition in the CSS).
// Here we pair up what should morph: the project name in a list becomes the
// heading on the project page, and the work preview becomes its screenshot.

const indexOfUrl = (url) => {
    if (!url) return -1;
    const clean = new URL(url, location.href);
    clean.hash = '';
    return projects.findIndex((p) => projectUrl(p.slug) === clean.href);
};

function pairUp(index, transition) {
    const named = [];
    const name = (el, value) => {
        if (!el) return;
        el.style.viewTransitionName = value;
        named.push(el);
    };
    const url = projectUrl(projects[index].slug);
    const title = $$('a.row').find((a) => a.href === url && $('.t', a));
    if (title) {
        name($('.p-head h1'), 'none');
        name($('.t', title), 'project-title');
    }
    if (preview) {
        showPreview(index);
        const img = $('img', preview);
        if (!img.hidden) name(img, 'project-shot');
    }
    transition.finished.finally(() => named.forEach((el) => { el.style.viewTransitionName = ''; }));
}

addEventListener('pageswap', (event) => {
    if (!event.viewTransition || !event.activation?.entry) return;
    const index = indexOfUrl(event.activation.entry.url);
    if (index >= 0) pairUp(index, event.viewTransition);
});

addEventListener('pagereveal', (event) => {
    if (!event.viewTransition) return;
    // The morph is the entrance, so skip the wipe-in on headings.
    $$('.reveal').forEach((el) => el.classList.remove('reveal'));
    if (here >= 0) return;
    const index = indexOfUrl(window.navigation?.activation?.from?.url);
    if (index >= 0) pairUp(index, event.viewTransition);
});
