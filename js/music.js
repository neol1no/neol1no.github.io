// One audio element for the whole visit. Pages swap around it, so a track
// keeps playing while you move between projects.
//
// Anything in the DOM can join in through data attributes, which is why the
// mini player, the menu and the Now section stay in sync without knowing
// about each other:
//   data-m="toggle|next|prev|mute"   buttons
//   data-m-track="1"                 jump to a track
//   data-m-seek / data-m-volume      range inputs
//   data-m-title / -artist / -art / -time / -total     outputs

import { songs } from './data.js';

export function createMusic({ asset, settings, save, say, onChange }) {
    const audio = new Audio();
    audio.preload = 'none';

    let index = Math.min(settings.track ?? 0, songs.length - 1);
    let seeking = false;
    let lastVolume = settings.volume || 0.5;
    audio.volume = settings.volume ?? 0.5;

    const song = () => songs[index];
    const format = (seconds) => {
        if (!Number.isFinite(seconds)) return '0:00';
        const whole = Math.floor(seconds);
        return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
    };

    function setRange(input, value) {
        input.value = value;
        const span = input.max - input.min || 1;
        input.style.setProperty('--fill', `${((value - input.min) / span) * 100}%`);
    }

    function syncProgress() {
        const progress = audio.duration ? audio.currentTime / audio.duration : 0;
        if (!seeking) document.querySelectorAll('[data-m-seek]').forEach((input) => setRange(input, progress * 1000));
        document.querySelectorAll('[data-m-time]').forEach((el) => { el.textContent = format(audio.currentTime); });
        document.querySelectorAll('[data-m-total]').forEach((el) => { el.textContent = format(audio.duration); });
        document.querySelectorAll('[data-m-dots]').forEach((row) => {
            const lit = Math.round(progress * row.children.length);
            [...row.children].forEach((dot, i) => dot.classList.toggle('on', i < lit));
        });
    }

    function sync() {
        const { title, artist, art } = song();
        document.querySelectorAll('[data-m-title]').forEach((el) => { el.textContent = title; });
        document.querySelectorAll('[data-m-artist]').forEach((el) => { el.textContent = artist; });
        document.querySelectorAll('img[data-m-art]').forEach((img) => {
            const src = asset(art);
            if (img.src !== src) img.src = src;
        });
        document.querySelectorAll('[data-m-track]').forEach((el) => {
            if (Number(el.dataset.mTrack) === index) el.setAttribute('aria-current', 'true');
            else el.removeAttribute('aria-current');
        });
        document.querySelectorAll('[data-m="toggle"]').forEach((el) => {
            el.setAttribute('aria-label', audio.paused ? `Play ${title}` : `Pause ${title}`);
        });
        document.querySelectorAll('[data-m-volume]').forEach((input) => setRange(input, audio.volume * 100));
        document.documentElement.classList.toggle('playing', !audio.paused);
        document.documentElement.classList.toggle('muted', audio.volume === 0);
        syncProgress();
    }

    function load(next) {
        index = (next + songs.length) % songs.length;
        settings.track = index;
        save();
        audio.src = asset(song().src);
        if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: song().title,
                artist: song().artist,
                artwork: [{ src: asset(song().art), sizes: '500x500', type: 'image/jpeg' }],
            });
        }
    }

    function play() {
        if (!audio.src) load(index);
        audio.play().catch(() => say(`Can't play ${song().title}. Try another track.`));
    }

    function jump(next) {
        const wasPlaying = !audio.paused;
        load(next);
        if (wasPlaying) play();
        sync();
        onChange();
    }

    const actions = {
        toggle: () => (audio.paused ? play() : audio.pause()),
        next: () => jump(index + 1),
        prev: () => jump(audio.currentTime > 4 ? index : index - 1),
        mute() {
            if (audio.volume > 0) {
                lastVolume = audio.volume;
                audio.volume = 0;
            } else {
                audio.volume = lastVolume;
            }
        },
    };

    document.addEventListener('click', (event) => {
        const control = event.target.closest('[data-m], [data-m-track]');
        if (!control) return;
        if (control.dataset.m) {
            actions[control.dataset.m]();
        } else {
            load(Number(control.dataset.mTrack));
            play();
            sync();
        }
    });

    document.addEventListener('input', (event) => {
        const { target } = event;
        if (target.matches('[data-m-seek]')) {
            seeking = true;
            setRange(target, target.value);
            if (audio.duration) audio.currentTime = (target.value / 1000) * audio.duration;
        } else if (target.matches('[data-m-volume]')) {
            audio.volume = target.value / 100;
        }
    });
    document.addEventListener('change', (event) => {
        if (event.target.matches('[data-m-seek]')) seeking = false;
    });

    audio.addEventListener('timeupdate', syncProgress);
    audio.addEventListener('loadedmetadata', syncProgress);
    audio.addEventListener('ended', () => {
        load(index + 1);
        play();
    });
    ['play', 'pause'].forEach((type) => audio.addEventListener(type, () => {
        sync();
        onChange();
    }));
    audio.addEventListener('volumechange', () => {
        settings.volume = audio.volume;
        save();
        sync();
    });

    if ('mediaSession' in navigator) {
        navigator.mediaSession.setActionHandler('play', play);
        navigator.mediaSession.setActionHandler('pause', () => audio.pause());
        navigator.mediaSession.setActionHandler('nexttrack', actions.next);
        navigator.mediaSession.setActionHandler('previoustrack', actions.prev);
    }

    return {
        sync,
        isPlaying: () => !audio.paused,
        title: () => song().title,
    };
}
