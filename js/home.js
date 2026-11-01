// Everything that only exists on the home page. Runs on every arrival,
// including when the router swaps the page in.

import { projects, filters, stack, links, transition } from './data.js';

let presenceTimer = 0;

function escape(text) {
    return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export function renderWork(page, { asset, focus }) {
    const list = page.querySelector('[data-work-list]');
    const filterBar = page.querySelector('[data-work-filters]');
    const stage = page.querySelector('[data-stage]');
    if (!list) return;

    list.innerHTML = projects.map((project) => `
        <li data-filter="${project.filter}" style="--row-name: row-${project.slug}">
            <a class="row" href="${asset(`projects/${project.slug}.html`)}" data-slug="${project.slug}" data-esp="${escape(project.title)}" style="--hue: ${project.hue}">
                <img class="row-thumb" src="${asset(project.image)}" alt="" loading="lazy" width="640" height="400">
                <span class="row-name">${escape(project.title)}</span>
                <span class="row-stack">${escape(project.stack)}</span>
                <span class="row-blurb">${escape(project.blurb)}</span>
            </a>
        </li>`).join('');

    filterBar.innerHTML = filters.map((filter, i) => `
        <button type="button" class="chip" data-id="${filter.id}" aria-pressed="${i === 0}">${filter.label}</button>`).join('');

    const frames = [...stage.querySelectorAll('.stage-shot')];
    const blurb = stage.querySelector('[data-stage-blurb]');
    let visible = 0;
    let current = null;

    function show(slug) {
        if (slug === current) return;
        current = slug;
        const project = projects.find((p) => p.slug === slug);
        list.querySelectorAll('.row').forEach((row) => row.classList.toggle('is-active', row.dataset.slug === slug));
        blurb.textContent = project.blurb;

        const src = asset(project.image);
        if (frames[visible].src === src) return;

        const next = frames[1 - visible];
        next.onload = () => {
            if (current !== slug) return;
            frames[visible].classList.remove('is-visible');
            next.classList.add('is-visible');
            visible = 1 - visible;
        };
        next.src = src;
        next.alt = `${project.title} screenshot`;
    }

    list.addEventListener('pointerover', (event) => {
        const row = event.target.closest('.row');
        if (row) show(row.dataset.slug);
    });
    list.addEventListener('focusin', (event) => {
        const row = event.target.closest('.row');
        if (row) show(row.dataset.slug);
    });

    filterBar.addEventListener('click', (event) => {
        const chip = event.target.closest('.chip');
        if (!chip) return;

        const apply = () => {
            const id = chip.dataset.id;
            filterBar.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === chip));
            let first = null;
            list.querySelectorAll('li').forEach((item) => {
                item.hidden = id !== 'all' && item.dataset.filter !== id;
                if (!item.hidden) first ??= item.querySelector('.row');
            });
            if (first) show(first.dataset.slug);
        };

        list.classList.add('is-filtering');
        transition(apply).finally(() => list.classList.remove('is-filtering'));
    });

    // Coming back from a project, the stage has to show it straight away so
    // its screenshot can fly home.
    frames[0].src = asset(projects.find((p) => p.slug === focus)?.image ?? projects[0].image);
    frames[0].classList.add('is-visible');
    show(focus ?? projects[0].slug);
    requestIdleCallback?.(() => projects.forEach((p) => { new Image().src = asset(p.image); }));
}

export function renderInventory(page, { asset }) {
    const grid = page.querySelector('[data-inventory]');
    const tooltip = page.querySelector('[data-tooltip]');
    if (!grid) return;

    const usedIn = (name) => projects.filter((p) => p.tech.includes(name)).map((p) => p.title);

    grid.innerHTML = stack.map((item) => {
        const count = usedIn(item.name).length;
        return `
        <button type="button" class="slot" data-name="${escape(item.name)}" data-esp="${escape(item.name)}" aria-label="${escape(item.name)}">
            <img src="${asset(`assets/icons/${item.icon}.svg`)}" alt="" width="34" height="34">
            ${count > 1 ? `<span class="slot-count">${count}</span>` : ''}
        </button>`;
    }).join('');

    function open(slot) {
        const item = stack.find((s) => s.name === slot.dataset.name);
        const used = usedIn(item.name);
        tooltip.innerHTML = `
            <strong>${escape(item.name)}</strong>
            <span class="tooltip-group">${escape(item.group)}</span>
            ${used.length ? `<span class="tooltip-used">${used.map(escape).join('<br>')}</span>` : ''}`;
        tooltip.hidden = false;

        const box = grid.getBoundingClientRect();
        const rect = slot.getBoundingClientRect();
        const x = Math.min(rect.left - box.left + rect.width / 2 - 12, box.width - tooltip.offsetWidth);
        tooltip.style.transform = `translate(${Math.max(0, x)}px, ${rect.top - box.top - tooltip.offsetHeight - 10}px)`;
    }

    const close = () => { tooltip.hidden = true; };

    grid.addEventListener('pointerover', (event) => {
        const slot = event.target.closest('.slot');
        if (slot) open(slot);
    });
    grid.addEventListener('pointerleave', close);
    grid.addEventListener('focusin', (event) => {
        const slot = event.target.closest('.slot');
        if (slot) open(slot);
    });
    grid.addEventListener('focusout', close);
    grid.addEventListener('click', (event) => {
        const slot = event.target.closest('.slot');
        if (slot) open(slot);
    });
}

const STATUS = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };

function describe(data) {
    const custom = data.activities?.find((a) => a.type === 4)?.state;
    if (data.listening_to_spotify) return `Listening to ${data.spotify.song}`;
    const activity = data.activities?.find((a) => a.type !== 4);
    if (activity) return `Playing ${activity.name}`;
    return custom || 'Not doing anything right now';
}

async function loadPresence(card) {
    try {
        const response = await fetch(`https://api.lanyard.rest/v1/users/${links.discordId}`);
        const { success, data } = await response.json();
        if (!success) throw new Error('No presence');
        const status = data.discord_status || 'offline';
        const user = data.discord_user;
        card.dataset.status = status;
        card.querySelector('[data-discord-state]').textContent = STATUS[status] ?? status;
        card.querySelector('[data-discord-activity]').textContent = describe(data);
        if (user?.avatar) {
            card.querySelector('[data-discord-avatar]').src = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=96`;
        }
    } catch {
        card.querySelector('[data-discord-state]').textContent = 'Status unavailable';
        card.querySelector('[data-discord-activity]').textContent = 'Message me any time';
    }
}

export function renderPresence(page) {
    clearInterval(presenceTimer);
    const card = page.querySelector('[data-discord]');
    if (!card) return;
    loadPresence(card);
    presenceTimer = setInterval(() => {
        if (document.visibilityState === 'visible' && card.isConnected) loadPresence(card);
    }, 30000);
}
