// The shell: HUD, menu, lightbox and the router that keeps it all alive
// between pages. Pages themselves are plain HTML with a <main id="page">.

import { projects, songs, links, stack, SKY_HUE, transition } from './data.js';
import { createWorld } from './world.js';
import { createMusic } from './music.js';
import { renderWork, renderInventory, renderPresence } from './home.js';
import { setFx } from './fx.js';

const root = new URL('../', import.meta.url);
const asset = (path) => new URL(path, root).href;
const home = asset('index.html');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(hover: none)');

/* Settings */

const SETTINGS_KEY = 'neo.settings';
const settings = (() => {
    try {
        return { hue: SKY_HUE, modules: {}, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
    } catch {
        return { hue: SKY_HUE, modules: {} };
    }
})();

function save() {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
        // Private windows can refuse storage. Settings then last for the visit.
    }
}

/* Shell markup */

const icon = {
    play: '<svg class="i-play" viewBox="0 0 8 8" aria-hidden="true"><path d="M2 1h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2z"/></svg>',
    pause: '<svg class="i-pause" viewBox="0 0 8 8" aria-hidden="true"><path d="M2 1h1v6H2zM5 1h1v6H5z"/></svg>',
    next: '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M1 1h1v1h1v1h1v2H3v1H2v1H1zM5 1h1v6H5z"/></svg>',
    prev: '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M6 1h1v6H6V6H5V5H4V3h1V2h1zM2 1h1v6H2z"/></svg>',
    volume: '<svg viewBox="0 0 8 8" aria-hidden="true"><path d="M0 3h2V2h1V1h1v6H3V6H2V5H0zM5 3h1v2H5zM6 2h1v4H6z"/></svg>',
};

const modules = [
    { id: 'esp', name: 'ESP', suffix: 'Box', about: 'Draws boxes, names and distances around everything on the page.' },
    { id: 'tracers', name: 'Tracers', about: 'Adds lines from the bottom of the screen. Needs ESP.' },
    { id: 'trails', name: 'Trails', about: 'Leaves pixels behind your cursor.' },
    { id: 'keystrokes', name: 'Keystrokes', about: 'Shows the keys and mouse buttons you press.' },
    { id: 'stream', name: 'Stream proof', about: 'Hides the HUD so you can just read the page.' },
];

const shell = document.createElement('div');
shell.innerHTML = `
    <a class="skip" href="#page">Skip to content</a>
    <header class="hud" data-hud>
        <div class="hud-mark">
            <a class="mark" href="${home}" aria-label="Neo, home">Neo.</a>
            <span class="hud-meta"><span data-clock>00:00</span> Germany</span>
            <span class="hud-meta hud-y" aria-hidden="true">Y <span data-depth>64</span></span>
        </div>
        <nav class="arraylist" aria-label="Site">
            <button type="button" class="menu-toggle" data-open="goto">
                <span>Menu</span><kbd>RShift</kbd>
            </button>
            <ul data-arraylist></ul>
        </nav>
    </header>

    <div class="chat" data-chat role="status" aria-live="polite"></div>

    <section class="mini" aria-label="Music player">
        <button type="button" class="mini-play" data-m="toggle">
            <img data-m-art alt="" width="44" height="44">
            <span class="mini-icon">${icon.play}${icon.pause}</span>
        </button>
        <button type="button" class="mini-text" data-open="music" aria-label="Open music">
            <strong data-m-title></strong>
            <span data-m-artist></span>
        </button>
        <button type="button" class="mini-next" data-m="next" aria-label="Next track">${icon.next}</button>
        <span class="mini-bar" aria-hidden="true"></span>
    </section>

    <div class="keys" data-keys hidden aria-hidden="true">
        <span data-key="KeyW" class="key-w">W</span>
        <span data-key="KeyA">A</span><span data-key="KeyS">S</span><span data-key="KeyD">D</span>
        <span data-key="mouse0" class="key-wide">LMB</span><span data-key="mouse2" class="key-wide">RMB</span>
        <span data-cps class="key-full">0 CPS</span>
    </div>

    <dialog class="menu" data-menu aria-label="Menu">
        <div class="menu-window">
            <div class="menu-rail">
                <p class="menu-brand"><img src="${asset('assets/gengar.gif')}" alt="" width="28" height="28"> Neo.</p>
                <div role="tablist" aria-label="Menu sections">
                    <button type="button" role="tab" data-tab="goto" aria-selected="true">Go to</button>
                    <button type="button" role="tab" data-tab="modules" aria-selected="false">Modules</button>
                    <button type="button" role="tab" data-tab="music" aria-selected="false">Music</button>
                </div>
                <button type="button" class="menu-close" data-close>Close <kbd>Esc</kbd></button>
            </div>

            <div class="menu-pane" data-pane="goto">
                <label class="menu-search">
                    <span class="sr-only">Search pages and projects</span>
                    <input type="search" data-search placeholder="Search projects" autocomplete="off" spellcheck="false">
                </label>
                <ul class="menu-list" data-results></ul>
            </div>

            <div class="menu-pane" data-pane="modules" hidden>
                <ul class="menu-modules">
                    ${modules.map((m) => `
                    <li>
                        <button type="button" class="module" role="switch" aria-checked="false" data-module="${m.id}">
                            <span><strong>${m.name}</strong><small>${m.about}</small></span>
                            <span class="switch" aria-hidden="true"></span>
                        </button>
                    </li>`).join('')}
                </ul>
                <label class="menu-color">
                    <span>Menu color</span>
                    <input type="range" class="range range-hue" min="0" max="360" step="1" data-hue-input>
                </label>
            </div>

            <div class="menu-pane" data-pane="music" hidden>
                <div class="deck">
                    <img data-m-art alt="" width="96" height="96">
                    <div>
                        <strong data-m-title></strong>
                        <span data-m-artist></span>
                        <div class="deck-controls">
                            <button type="button" data-m="prev" aria-label="Previous track">${icon.prev}</button>
                            <button type="button" class="deck-play" data-m="toggle">${icon.play}${icon.pause}</button>
                            <button type="button" data-m="next" aria-label="Next track">${icon.next}</button>
                        </div>
                    </div>
                </div>
                <label class="deck-seek">
                    <span class="sr-only">Seek</span>
                    <span data-m-time>0:00</span>
                    <input type="range" class="range" min="0" max="1000" value="0" data-m-seek>
                    <span data-m-total>0:00</span>
                </label>
                <ul class="menu-list">
                    ${songs.map((song, i) => `
                    <li><button type="button" class="menu-item" data-m-track="${i}">
                        <img src="${asset(song.art)}" alt="" width="36" height="36" loading="lazy">
                        <span>${song.title}</span><small>${song.artist}</small>
                    </button></li>`).join('')}
                </ul>
                <div class="deck-foot">
                    <button type="button" class="deck-mute" data-m="mute" aria-label="Mute">${icon.volume}</button>
                    <label><span class="sr-only">Volume</span><input type="range" class="range" min="0" max="100" data-m-volume></label>
                    <a href="${links.soundcloud}" target="_blank" rel="noopener">My SoundCloud</a>
                </div>
            </div>
        </div>
    </dialog>

    <dialog class="lightbox" data-lightbox aria-label="Screenshot">
        <img data-lightbox-image alt="">
        <p class="lightbox-count" data-lightbox-count></p>
        <button type="button" class="lightbox-prev" data-step="-1" aria-label="Previous screenshot">${icon.prev}</button>
        <button type="button" class="lightbox-next" data-step="1" aria-label="Next screenshot">${icon.next}</button>
        <button type="button" class="lightbox-close" data-close>Close <kbd>Esc</kbd></button>
    </dialog>`;
document.body.prepend(...shell.children);

const $ = (selector) => document.querySelector(selector);
const page = () => $('#page');

/* Chat, used for every small confirmation */

const chat = $('[data-chat]');

function say(text) {
    const line = document.createElement('p');
    line.textContent = text;
    chat.append(line);
    while (chat.children.length > 4) chat.firstChild.remove();
    setTimeout(() => {
        line.classList.add('is-leaving');
        setTimeout(() => line.remove(), 400);
    }, 4600);
}

async function copyDiscord() {
    try {
        await navigator.clipboard.writeText(links.discordName);
        say(`Copied ${links.discordName} to your clipboard`);
    } catch {
        say(`Discord: ${links.discordName}`);
    }
}

/* Arraylist */

const arraylist = $('[data-arraylist]');
let activeRow = null;

function rows() {
    const list = [
        { id: 'work', name: 'Work', suffix: projects.length, href: `${home}#work` },
        { id: 'now', name: 'Now', suffix: 'Germany', href: `${home}#now` },
        { id: 'stack', name: 'Stack', suffix: stack.length, href: `${home}#stack` },
        { id: 'contact', name: 'Contact', href: `${home}#contact` },
    ];
    if (music?.isPlaying()) list.push({ id: 'music', name: 'Music', suffix: music.title(), open: 'music' });
    modules.forEach((m) => {
        if (settings.modules[m.id]) list.push({ id: m.id, name: m.name, suffix: m.suffix, open: 'modules' });
    });
    const width = (row) => `${row.name} ${row.suffix ?? ''}`.trim().length;
    return list.sort((a, b) => width(b) - width(a));
}

function renderArraylist() {
    const before = new Map([...arraylist.children].map((el) => [el.dataset.id, el.getBoundingClientRect()]));

    const next = rows().map((row, i) => {
        const li = [...arraylist.children].find((el) => el.dataset.id === row.id) ?? document.createElement('li');
        li.dataset.id = row.id;
        li.style.setProperty('--i', i);
        const inner = `<span>${row.name}</span>${row.suffix !== undefined ? `<small>${row.suffix}</small>` : ''}`;
        const tag = row.href ? 'a' : 'button';
        const attrs = row.href ? `href="${row.href}"` : `type="button" data-open="${row.open}"`;
        const html = `<${tag} ${attrs}>${inner}</${tag}>`;
        if (li.dataset.html !== html) {
            li.dataset.html = html;
            li.innerHTML = html;
        }
        return li;
    });
    arraylist.replaceChildren(...next);
    markActiveRow();

    if (calm.matches) return;
    next.forEach((li) => {
        const old = before.get(li.dataset.id);
        const rect = li.getBoundingClientRect();
        if (!old) {
            li.animate([{ transform: 'translateX(105%)' }, { transform: 'none' }],
                { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
        } else if (old.top !== rect.top) {
            li.animate([{ transform: `translateY(${old.top - rect.top}px)` }, { transform: 'none' }],
                { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
    });
}

function markActiveRow() {
    [...arraylist.children].forEach((li) => li.classList.toggle('is-current', li.dataset.id === activeRow));
}

let sectionWatcher = null;

function watchSections() {
    sectionWatcher?.disconnect();
    activeRow = null;
    markActiveRow();
    sectionWatcher = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) activeRow = entry.target.id;
            else if (activeRow === entry.target.id) activeRow = null;
        });
        markActiveRow();
    }, { rootMargin: '-45% 0px -50% 0px' });
    page().querySelectorAll('section[id]').forEach((section) => sectionWatcher.observe(section));
}

/* Scroll: depth readout, and the HUD tucks away while reading */

const depth = $('[data-depth]');
let lastY = scrollY;

function onScroll() {
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    depth.textContent = Math.round(64 - (max > 0 ? y / max : 0) * 128);

    if (Math.abs(y - lastY) > 6) {
        const reading = y > innerHeight * 0.5 && y > lastY;
        document.body.classList.toggle('is-reading', reading);
        lastY = y;
    }
    document.body.classList.toggle('is-scrolled', y > 40);
}
addEventListener('scroll', onScroll, { passive: true });

/* Clock */

function tick() {
    const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });
    document.querySelectorAll('[data-clock]').forEach((el) => { el.textContent = time; });
}
setInterval(tick, 10000);

/* Menu */

const menu = $('[data-menu]');
const search = $('[data-search]');
const results = $('[data-results]');

const destinations = [
    { label: 'Home', meta: 'Page', href: home },
    { label: 'Work', meta: 'Section', href: `${home}#work` },
    { label: 'Now', meta: 'Section', href: `${home}#now` },
    { label: 'Stack', meta: 'Section', href: `${home}#stack` },
    { label: 'Contact', meta: 'Section', href: `${home}#contact` },
    ...projects.map((p) => ({ label: p.title, meta: p.stack, href: asset(`projects/${p.slug}.html`), image: p.image })),
];

function renderResults() {
    const query = search.value.trim().toLowerCase();
    const matches = destinations.filter((d) => `${d.label} ${d.meta}`.toLowerCase().includes(query));
    results.innerHTML = matches.length
        ? matches.map((d) => `
            <li><a class="menu-item" href="${d.href}">
                ${d.image ? `<img src="${asset(d.image)}" alt="" width="36" height="36" loading="lazy">` : '<i class="menu-dot"></i>'}
                <span>${d.label}</span><small>${d.meta}</small>
            </a></li>`).join('')
        : `<li class="menu-empty">Nothing matches "${search.value.replace(/</g, '&lt;')}". Try a language, like Java.</li>`;
}

function setTab(name) {
    menu.querySelectorAll('[data-tab]').forEach((tab) => tab.setAttribute('aria-selected', tab.dataset.tab === name));
    menu.querySelectorAll('[data-pane]').forEach((pane) => { pane.hidden = pane.dataset.pane !== name; });
}

function openMenu(tab = 'goto') {
    setTab(tab);
    if (!menu.open) {
        search.value = '';
        renderResults();
        menu.showModal();
    }
    music.sync();
    if (tab === 'goto' && !touch.matches) search.focus();
}

function closeMenu() {
    if (menu.open) menu.close();
}

function toggleMenu() {
    if (menu.open) closeMenu();
    else openMenu();
}

search.addEventListener('input', renderResults);
search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') results.querySelector('a')?.click();
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        results.querySelector('a')?.focus();
    }
});
results.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const items = [...results.querySelectorAll('a')];
    const next = items.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) search.focus();
    else items[next]?.focus();
});

menu.addEventListener('click', (event) => {
    if (event.target === menu) closeMenu();
    const tab = event.target.closest('[data-tab]');
    if (tab) openMenu(tab.dataset.tab);
});

// Clients open their menu on Right Shift. Wait for keyup so that holding it
// for a capital letter somewhere else never counts.
let shiftAlone = false;
addEventListener('keydown', (event) => {
    shiftAlone = event.code === 'ShiftRight';
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        toggleMenu();
    }
});
addEventListener('keyup', (event) => {
    if (event.code !== 'ShiftRight' || !shiftAlone) return;
    shiftAlone = false;
    if (lightbox.open) return;
    const typing = event.target.matches?.('input:not([type=range]), textarea');
    if (!typing || !event.target.value) toggleMenu();
});

/* Modules */

const hudKeys = $('[data-keys]');
const hueInput = $('[data-hue-input]');

function applyModules() {
    const on = settings.modules;
    setFx('esp', !!on.esp);
    setFx('tracers', !!on.tracers);
    setFx('trails', !!on.trails);
    hudKeys.hidden = !on.keystrokes || touch.matches;
    document.body.classList.toggle('is-stream', !!on.stream);
    menu.querySelectorAll('[data-module]').forEach((button) => {
        button.setAttribute('aria-checked', !!on[button.dataset.module]);
    });
    renderArraylist();
}

menu.addEventListener('click', (event) => {
    const button = event.target.closest('[data-module]');
    if (!button) return;
    const id = button.dataset.module;
    settings.modules[id] = !settings.modules[id];
    if (id === 'tracers' && settings.modules.tracers) settings.modules.esp = true;
    if (id === 'esp' && !settings.modules.esp) settings.modules.tracers = false;
    save();
    applyModules();
    const name = modules.find((m) => m.id === id).name;
    say(`${name} ${settings.modules[id] ? 'enabled' : 'disabled'}`);
});

function applyHue() {
    document.documentElement.style.setProperty('--hue', settings.hue);
    hueInput.value = settings.hue;
    hueInput.style.setProperty('--fill', `${(settings.hue / 360) * 100}%`);
    world.setHue(projectHere()?.hue ?? settings.hue);
}

hueInput.addEventListener('input', () => {
    settings.hue = Number(hueInput.value);
    save();
    applyHue();
});

let clicks = [];
const cps = $('[data-cps]');
const press = (code, down) => hudKeys.querySelector(`[data-key="${code}"]`)?.classList.toggle('is-down', down);
addEventListener('keydown', (event) => press(event.code, true));
addEventListener('keyup', (event) => press(event.code, false));
addEventListener('pointerdown', (event) => {
    press(`mouse${event.button}`, true);
    if (hudKeys.hidden) return;
    const now = performance.now();
    clicks = clicks.filter((t) => now - t < 1000).concat(now);
    cps.textContent = `${clicks.length} CPS`;
});
addEventListener('pointerup', (event) => press(`mouse${event.button}`, false));

/* Lightbox */

const lightbox = $('[data-lightbox]');
const lightboxImage = $('[data-lightbox-image]');
const lightboxCount = $('[data-lightbox-count]');
let shots = [];
let shotIndex = 0;

function showShot(index) {
    shotIndex = (index + shots.length) % shots.length;
    const shot = shots[shotIndex];
    lightboxImage.src = shot.currentSrc || shot.src;
    lightboxImage.alt = shot.alt;
    lightboxCount.textContent = shots.length > 1 ? `${shotIndex + 1} of ${shots.length}` : '';
    lightbox.classList.toggle('is-single', shots.length < 2);
}

function openLightbox(shot) {
    shots = [...page().querySelectorAll('[data-shot]')];
    shot.style.viewTransitionName = 'zoom';
    transition(() => {
        shot.style.viewTransitionName = '';
        lightboxImage.style.viewTransitionName = 'zoom';
        showShot(shots.indexOf(shot));
        lightbox.showModal();
    });
}

function closeLightbox() {
    const shot = shots[shotIndex];
    transition(() => {
        lightboxImage.style.viewTransitionName = '';
        lightbox.close();
        shot.style.viewTransitionName = 'zoom';
        shot.scrollIntoView({ block: 'nearest' });
    });
    setTimeout(() => { shot.style.viewTransitionName = ''; }, 600);
}

lightbox.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeLightbox();
});
lightbox.addEventListener('click', (event) => {
    const step = event.target.closest('[data-step]');
    if (step) showShot(shotIndex + Number(step.dataset.step));
    else if (event.target === lightbox || event.target.closest('[data-close]')) closeLightbox();
});
lightbox.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') showShot(shotIndex + 1);
    if (event.key === 'ArrowLeft') showShot(shotIndex - 1);
});

let swipeStart = null;
lightbox.addEventListener('pointerdown', (event) => { swipeStart = event.clientX; });
lightbox.addEventListener('pointerup', (event) => {
    const distance = event.clientX - (swipeStart ?? event.clientX);
    if (Math.abs(distance) > 60 && event.pointerType !== 'mouse') showShot(shotIndex + (distance < 0 ? 1 : -1));
    swipeStart = null;
});

/* Clicks that belong to the shell */

document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open]');
    if (opener) openMenu(opener.dataset.open);

    if (event.target.closest('[data-copy-discord]')) copyDiscord();

    const shot = event.target.closest('[data-shot]');
    if (shot) openLightbox(shot);

    const closer = event.target.closest('[data-menu] [data-close]');
    if (closer) closeMenu();
});

/* Router: real URLs and real pages, but only <main> changes */

const cache = new Map();
const normalize = (url) => {
    const next = new URL(url, location.href);
    next.pathname = next.pathname.replace(/\/index\.html$/, '/');
    return next;
};

function fetchPage(url) {
    const key = normalize(url).pathname;
    if (!cache.has(key)) {
        cache.set(key, fetch(key).then((response) => {
            if (!response.ok) throw new Error(`${response.status}`);
            return response.text();
        }).catch((error) => {
            cache.delete(key);
            throw error;
        }));
    }
    return cache.get(key);
}

function projectHere() {
    const slug = location.pathname.match(/projects\/([^/]+?)(\.html)?$/)?.[1];
    return projects.find((p) => p.slug === slug);
}

function initPage(from) {
    const here = projectHere();
    const main = page();
    world.draw();
    world.setHue(here?.hue ?? settings.hue);
    if (here) main.style.setProperty('--hue', here.hue);

    renderWork(main, { asset, focus: from });
    renderInventory(main, { asset });
    renderPresence(main);
    renderNext(main, here);

    tick();
    music.sync();
    watchSections();
    onScroll();
}

function renderNext(main, here) {
    const slot = main.querySelector('[data-next]');
    if (!slot || !here) return;
    const next = projects[(projects.indexOf(here) + 1) % projects.length];
    slot.innerHTML = `
        <a class="next" href="${asset(`projects/${next.slug}.html`)}" data-esp="Next project" style="--hue: ${next.hue}">
            <span class="next-label">Next project</span>
            <span class="next-title">${next.title}</span>
            <img src="${asset(next.image)}" alt="" loading="lazy">
        </a>`;
}

// Names the elements that should fly between the two pages.
function nameShared(main, slug) {
    const row = main.querySelector(`.row[data-slug="${slug}"]`);
    if (row) {
        const stage = main.querySelector('[data-stage]');
        const stageShown = stage && getComputedStyle(stage).display !== 'none';
        const image = stageShown ? stage.querySelector('.stage-shot.is-visible') : row.querySelector('.row-thumb');
        if (image) image.style.viewTransitionName = 'shot';
        row.querySelector('.row-name').style.viewTransitionName = 'title';
        return;
    }
    const hero = main.querySelector('.p-shot');
    const title = main.querySelector('h1');
    if (hero) hero.style.viewTransitionName = 'shot';
    if (title) title.style.viewTransitionName = 'title';
}

function waitForImage(main) {
    const image = main.querySelector('.p-shot, .stage-shot.is-visible');
    if (!image || image.complete) return null;
    return Promise.race([image.decode().catch(() => {}), new Promise((done) => { setTimeout(done, 300); })]);
}

let navigating = 0;

async function go(url, { push = true, scroll = null, slug = null } = {}) {
    const ticket = ++navigating;
    const target = normalize(url);
    let html;
    try {
        html = await fetchPage(target);
    } catch {
        location.href = target.href;
        return;
    }
    if (ticket !== navigating) return;

    const next = new DOMParser().parseFromString(html, 'text/html');
    const fromSlug = projectHere()?.slug;

    const swap = async () => {
        if (push) {
            history.replaceState({ ...history.state, scroll: scrollY }, '');
            history.pushState({ scroll: 0 }, '', target.href);
        }
        document.title = next.title;
        document.body.dataset.page = next.body.dataset.page;
        const main = next.querySelector('#page');
        page().replaceWith(document.adoptNode(main));
        initPage(fromSlug);

        if (scroll !== null) scrollTo({ top: scroll, behavior: 'instant' });
        else if (target.hash) document.querySelector(target.hash)?.scrollIntoView({ behavior: 'instant' });
        else scrollTo({ top: 0, behavior: 'instant' });
        onScroll();

        const shared = slug ?? projectHere()?.slug ?? fromSlug;
        if (shared) nameShared(page(), shared);
        await waitForImage(page());
    };

    const leaving = slug ?? fromSlug;
    if (leaving) nameShared(page(), leaving);
    await transition(swap);
    page().querySelectorAll('[style*="view-transition-name"]').forEach((el) => { el.style.viewTransitionName = ''; });
    page().focus({ preventScroll: true });
}

function eligible(link, event) {
    if (!link || event.defaultPrevented || event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (link.target || link.hasAttribute('download')) return false;
    if (link.origin !== location.origin) return false;
    return /(\/|\.html)$/.test(link.pathname) && !link.pathname.includes('/old/') && !link.pathname.includes('/concepts/');
}

document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!eligible(link, event)) return;

    const target = normalize(link.href);
    const samePage = target.pathname === normalize(location.href).pathname;
    event.preventDefault();
    closeMenu();

    if (samePage) {
        const section = target.hash && document.querySelector(target.hash);
        if (section) section.scrollIntoView();
        else if (!target.hash) scrollTo({ top: 0 });
        history.pushState({ scroll: 0 }, '', target.href);
        return;
    }
    go(target, { slug: link.dataset.slug });
});

const warm = (event) => {
    const link = event.target.closest?.('a[href]');
    if (link && link.origin === location.origin && /\.html$/.test(link.pathname)) fetchPage(link.href).catch(() => {});
};
document.addEventListener('pointerover', warm, { passive: true });
document.addEventListener('focusin', warm);

addEventListener('popstate', (event) => {
    go(location.href, { push: false, scroll: event.state?.scroll ?? 0 });
});

history.scrollRestoration = 'manual';
addEventListener('pagehide', () => history.replaceState({ ...history.state, scroll: scrollY }, ''));

/* Boot */

const world = createWorld($('#world'));
const music = createMusic({ asset, settings, save, say, onChange: renderArraylist });

applyHue();
initPage();
applyModules();

if (history.state?.scroll) scrollTo({ top: history.state.scroll, behavior: 'instant' });
else if (location.hash) document.querySelector(location.hash)?.scrollIntoView({ behavior: 'instant' });

try {
    if (!sessionStorage.getItem('neo.hint')) {
        sessionStorage.setItem('neo.hint', '1');
        setTimeout(() => say(touch.matches ? 'Tap Menu for modules and music' : 'Press Right Shift to open the menu'), 1600);
    }
} catch {
    // Storage blocked. Skip the hint.
}
