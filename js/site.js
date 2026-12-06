// Everything the pages share. Links between pages are loaded in place: the
// next page is fetched, its <body> swapped in inside a view transition, and
// initPage() wires it up. That keeps the music playing and lets a project's
// name and screenshot morph between the list and its page. Without
// JavaScript, every link is still an ordinary link.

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

const indexOfUrl = (url) => {
    if (!url) return -1;
    const clean = new URL(url, location.href);
    clean.hash = '';
    clean.search = '';
    return projects.findIndex((p) => projectUrl(p.slug) === clean.href);
};
const currentIndex = () => indexOfUrl(location.href);

/* ---------- cursor dot field ---------- */

let glowFrame = 0;
function placeGlow(x, y) {
    cancelAnimationFrame(glowFrame);
    glowFrame = requestAnimationFrame(() => {
        document.body.style.setProperty('--mx', `${x}px`);
        document.body.style.setProperty('--my', `${y}px`);
    });
}
addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') placeGlow(e.clientX, e.clientY);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => placeGlow(-999, -999));

/* ---------- toast ---------- */

const toast = document.createElement('div');
toast.className = 'toast';
toast.setAttribute('role', 'status');
toast.hidden = true;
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
    const menuButton = e.target.closest('[data-menu-btn]');
    if (menuButton) {
        const nav = $('.nav');
        const open = nav.classList.toggle('is-open');
        menuButton.setAttribute('aria-expanded', String(open));
        menuButton.textContent = open ? 'CLOSE' : 'MENU';
    }
});

/* ---------- clock ---------- */

const clockFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
function tickClocks() {
    const text = clockFormat.format(new Date());
    $$('[data-clock]').forEach((el) => { if (el.textContent !== text) el.textContent = text; });
}
setInterval(tickClocks, 5000);

/* ---------- discord presence (Lanyard) ---------- */

// Lanyard mirrors what Discord shows on a profile: avatar, display name,
// status, which devices are online, a custom status, Spotify, and rich
// presence activities (game, details, state, artwork and timestamps).

const STATUS = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };
const KIND = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' };
let presence = null;

function avatarUrl(user) {
    if (user?.avatar) {
        const ext = user.avatar.startsWith('a_') ? 'gif' : 'png';
        return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=128`;
    }
    const index = user?.id ? Number((BigInt(user.id) >> 22n) % 6n) : 0;
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

function artUrl(activity) {
    const image = activity.assets?.large_image;
    if (!image) return null;
    if (image.startsWith('mp:external/')) return `https://media.discordapp.net/external/${image.slice(12)}`;
    if (image.startsWith('mp:')) return `https://media.discordapp.net/${image.slice(3)}`;
    if (image.startsWith('spotify:')) return `https://i.scdn.co/image/${image.slice(8)}`;
    if (activity.application_id) return `https://cdn.discordapp.com/app-assets/${activity.application_id}/${image}.png`;
    return null;
}

function elapsed(start) {
    const total = Math.max(0, Math.floor((Date.now() - start) / 1000));
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return hours ? `${hours}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
}

function describeActivity(data) {
    if (data.listening_to_spotify && data.spotify) {
        const s = data.spotify;
        const length = s.timestamps ? (s.timestamps.end - s.timestamps.start) : 0;
        const at = s.timestamps ? Math.min(Date.now() - s.timestamps.start, length) : 0;
        return {
            kind: 'Listening to Spotify',
            name: s.song,
            detail: `by ${s.artist.replace(/;/g, ',')}`,
            time: length ? `${elapsed(Date.now() - at)} / ${elapsed(Date.now() - length)}` : '',
            art: s.album_art_url,
        };
    }
    const activity = data.activities?.find((a) => a.type !== 4);
    if (!activity) return null;
    return {
        kind: KIND[activity.type] ?? 'Playing',
        name: activity.name,
        detail: [activity.details, activity.state].filter(Boolean).join(' · '),
        time: activity.timestamps?.start ? `${elapsed(activity.timestamps.start)} elapsed` : '',
        art: artUrl(activity),
    };
}

function renderPresence() {
    const cards = $$('[data-discord]');
    if (!cards.length) return;
    cards.forEach((card) => {
        const set = (key, text) => { const el = $(`[data-dc-${key}]`, card); if (el) el.textContent = text; };
        if (!presence) return;
        if (presence.error) {
            set('state', 'Status unavailable');
            set('kind', 'Discord');
            set('act-name', 'Message me any time');
            return;
        }
        const data = presence;
        const user = data.discord_user || {};
        const status = data.discord_status || 'offline';
        card.dataset.status = status;

        const avatar = $('[data-dc-avatar]', card);
        const src = avatarUrl(user);
        if (avatar && avatar.dataset.src !== src) { avatar.src = src; avatar.dataset.src = src; }
        set('name', (user.global_name || user.username || links.discordName).toUpperCase());
        set('handle', `@${user.username || links.discordName}`);

        const devices = ['desktop', 'mobile', 'web'].filter((d) => data[`active_on_discord_${d}`]);
        set('state', [STATUS[status] ?? status, devices.join(' + ')].filter(Boolean).join(' · '));

        const custom = data.activities?.find((a) => a.type === 4);
        const customText = custom ? [custom.emoji?.name && !custom.emoji.id ? custom.emoji.name : '', custom.state || ''].join(' ').trim() : '';
        set('custom', customText ? `“${customText}”` : '');

        const activity = describeActivity(data);
        const art = $('[data-dc-art]', card);
        if (activity) {
            set('kind', activity.kind);
            set('act-name', activity.name);
            set('detail', [activity.detail, activity.time].filter(Boolean).join(' · '));
            if (art) {
                art.hidden = !activity.art;
                if (activity.art && art.dataset.src !== activity.art) { art.src = activity.art; art.dataset.src = activity.art; }
            }
        } else {
            set('kind', 'Activity');
            set('act-name', 'Not doing anything right now');
            set('detail', '');
            if (art) art.hidden = true;
        }
    });
}

async function loadPresence() {
    try {
        const response = await fetch(`https://api.lanyard.rest/v1/users/${links.discordId}`);
        const { success, data } = await response.json();
        if (!success) throw new Error('No presence');
        presence = data;
    } catch {
        if (!presence || presence.error) presence = { error: true };
    }
    renderPresence();
}
loadPresence();
setInterval(loadPresence, 30000);
setInterval(() => { if (!document.hidden) renderPresence(); }, 1000);

/* ---------- music ---------- */

const MUSIC_KEY = 'neo.music';
let musicSettings = {};
try { musicSettings = JSON.parse(localStorage.getItem(MUSIC_KEY)) || {}; } catch { /* private mode */ }
const music = createMusic({
    asset,
    settings: musicSettings,
    save: () => { try { localStorage.setItem(MUSIC_KEY, JSON.stringify(musicSettings)); } catch { /* ignore */ } },
    say,
    onChange: () => {},
});

/* ---------- lightbox ---------- */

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
const big = $('img', box);
let shots = [];
let shotIndex = 0;
let shotOpener = null;

function showShot(i) {
    shotIndex = (i + shots.length) % shots.length;
    big.src = shots[shotIndex].currentSrc || shots[shotIndex].src;
    big.alt = shots[shotIndex].alt;
    $('[data-lb-count]', box).textContent = `${pad(shotIndex + 1)} / ${pad(shots.length)}`;
}
function openShot(shot) {
    shots = $$('img[data-shot]');
    shotOpener = shot;
    showShot(shots.indexOf(shot));
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    $('[data-lb="close"]', box).focus();
}
function closeShot() {
    box.hidden = true;
    document.body.style.overflow = '';
    shotOpener?.focus();
}
document.addEventListener('click', (e) => {
    const shot = e.target.closest('img[data-shot]');
    if (shot) openShot(shot);
});
box.addEventListener('click', (e) => {
    const action = e.target.closest('[data-lb]')?.dataset.lb;
    if (action === 'prev') showShot(shotIndex - 1);
    else if (action === 'next') showShot(shotIndex + 1);
    else if (action === 'close' || e.target === box) closeShot();
});
document.addEventListener('keydown', (e) => {
    if (!box.hidden) {
        if (e.key === 'Escape') closeShot();
        if (e.key === 'ArrowLeft') showShot(shotIndex - 1);
        if (e.key === 'ArrowRight') showShot(shotIndex + 1);
        return;
    }
    const shot = e.target.closest?.('img[data-shot]');
    if (shot && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openShot(shot); }
});

/* ---------- per page ---------- */

const rowHtml = (p, i) => `
    <a class="row" href="${projectUrl(p.slug)}" data-i="${i}">
        <span class="n">${pad(i + 1)}</span>
        <span class="nm"><span class="t">${esc(p.title)}</span></span>
        <span class="st">${esc(p.stack)}</span>
    </a>`;

let showPreview = () => {};
let previewIndex = -1;
let destroyHero = null;

function initPreview() {
    const preview = $('[data-preview]');
    previewIndex = -1;
    if (!preview) { showPreview = () => {}; return; }
    const img = $('img', preview);
    const empty = $('[data-preview-empty]', preview);
    showPreview = (i) => {
        if (i === previewIndex) return;
        previewIndex = i;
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

function initPage() {
    $$('[data-ticker]').forEach((el) => {
        const text = `${stack.map((t) => t.name).join(' / ').toUpperCase()} / `;
        el.innerHTML = `<span>${esc(text)}</span><span aria-hidden="true">${esc(text)}</span>`;
    });
    $$('[data-stack]').forEach((el) => {
        el.innerHTML = stack.map((t) => `<div class="tile"><small>${esc(t.group)}</small><span>${esc(t.name)}</span></div>`).join('');
    });
    $$('[data-work-list]').forEach((el) => {
        el.innerHTML = projects.map(rowHtml).join('') + '<div class="rows-end"></div>';
    });
    $$('[data-count]').forEach((el) => { el.textContent = pad(projects.length); });
    initPreview();

    const here = currentIndex();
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

    $$('img[data-shot]').forEach((shot) => {
        shot.tabIndex = 0;
        shot.setAttribute('role', 'button');
    });

    $$('[data-m-dots]').forEach((row) => { row.innerHTML = '<span></span>'.repeat(24); });
    music.sync();
    tickClocks();
    renderPresence();

    const hero = $('[data-hero]');
    destroyHero = hero ? createHero(hero) : null;

    document.body.append(toast, box);
}

function destroyPage() {
    destroyHero?.();
    destroyHero = null;
}

/* ---------- router ---------- */

const pageCache = new Map();
function fetchPage(href) {
    const key = href.split('#')[0];
    if (!pageCache.has(key)) {
        pageCache.set(key, fetch(key).then((response) => {
            if (!response.ok) throw new Error(response.status);
            return response.text();
        }).catch((error) => {
            pageCache.delete(key);
            throw error;
        }));
    }
    return pageCache.get(key);
}

function routable(link, event) {
    if (!link || (event && (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey))) return null;
    if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return null;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !/(\.html|\/)$/.test(url.pathname)) return null;
    if (/\/old\/|\/concepts\//.test(url.pathname)) return null;
    // Same page with a hash: let the browser scroll.
    if (url.pathname === location.pathname && url.hash) return null;
    return url;
}

function rowFor(index) {
    const url = projectUrl(projects[index].slug);
    return $$('a.row').find((a) => a.href === url && $('.t', a));
}

let navId = 0;
let renderedPath = location.pathname;
let prevPath = null; // set once the visitor has navigated inside the site
async function go(href, { push = true, scroll = null } = {}) {
    const id = ++navId;
    if (push) prevPath = location.pathname;
    const url = new URL(href, location.href);
    let html;
    try {
        html = await fetchPage(url.href);
    } catch {
        location.href = url.href;
        return;
    }
    if (id !== navId) return;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (!$('#main', doc)) { location.href = url.href; return; }

    const from = currentIndex();
    const to = indexOfUrl(url.href);
    if (push) history.replaceState({ ...history.state, scroll: scrollY }, '');

    // Pair up what should morph. Names must be unique in each snapshot, so a
    // project page's own heading steps aside when a list row takes the name.
    const named = [];
    const name = (el, value) => {
        if (!el) return;
        el.style.viewTransitionName = value;
        named.push(el);
    };
    if (to >= 0) {
        const row = rowFor(to);
        if (row) {
            name($('.p-head h1'), 'none');
            name($('.t', row), 'project-title');
        }
        const previewImg = $('[data-preview] img');
        if (previewImg && !previewImg.hidden && previewIndex === to) name(previewImg, 'project-shot');
    }

    const update = () => {
        if (push) history.pushState({ scroll: 0 }, '', url.href);
        renderedPath = url.pathname;
        destroyPage();
        document.title = doc.title;
        document.body.replaceChildren(...[...doc.body.childNodes].map((node) => document.importNode(node, true)));
        initPage();
        if (from >= 0 && to < 0) {
            const row = rowFor(from);
            if (row) name($('.t', row), 'project-title');
            showPreview(from);
            const previewImg = $('[data-preview] img');
            if (previewImg && !previewImg.hidden) name(previewImg, 'project-shot');
        }
        // The morph is the heading's entrance, so skip its wipe-in.
        if (to >= 0) $('.p-head h1')?.classList.remove('reveal');
        // html has scroll-behavior: smooth; the swap must jump or the new snapshot is taken mid-scroll.
        if (scroll !== null) scrollTo({ top: scroll, behavior: 'instant' });
        else if (url.hash) $(url.hash)?.scrollIntoView({ behavior: 'instant' });
        else scrollTo({ top: 0, behavior: 'instant' });
        $('#main')?.focus({ preventScroll: true });
    };

    const clear = () => named.forEach((el) => { el.style.viewTransitionName = ''; });
    if (document.startViewTransition) {
        const transition = document.startViewTransition(update);
        transition.finished.finally(clear);
        transition.ready.catch(() => {});
    } else {
        update();
        clear();
        document.body.classList.add('page-in');
    }
}

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
history.replaceState({ ...history.state, scroll: history.state?.scroll ?? 0 }, '');

document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    const url = routable(link, e);
    if (!url) return;
    e.preventDefault();
    // Crumb link: step back in history when we came from that page, so scroll position returns.
    if (link.closest('.crumb') && prevPath === url.pathname) history.back();
    else go(url.href);
});

// Start loading a page as soon as someone shows interest in its link.
const warm = (e) => {
    const url = routable(e.target.closest?.('a[href]'));
    if (url) fetchPage(url.href).catch(() => {});
};
document.addEventListener('pointerover', warm, { passive: true });
document.addEventListener('focusin', warm);

addEventListener('popstate', (e) => {
    // Back from a #hash on the same page: the browser already scrolled.
    if (location.pathname === renderedPath) return;
    go(location.href, { push: false, scroll: e.state?.scroll ?? 0 });
});

initPage();
