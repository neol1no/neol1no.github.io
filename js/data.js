// Everything that lists projects reads from here: the work list, the menu,
// the inventory tooltips and the "next project" links.
//
// To add a project: copy a page in projects/, then add an entry below.
// hue tints the sky and buttons on that project's page (0-360).
// filter is one of: java, web, csharp, python.

export const projects = [
    {
        slug: 'eclipse-client',
        title: 'Eclipse Client',
        stack: 'Java / Fabric',
        tech: ['Java'],
        filter: 'java',
        hue: 20,
        image: 'assets/images/eclipse_client/gui_1.webp',
        blurb: '1.21.11 hybrid and macro client with a NanoVG UI and visual-first ghost-hacking modules.',
    },
    {
        slug: 'eclipse',
        title: 'Eclipse Macro',
        stack: 'Java / Fabric',
        tech: ['Java', 'Kotlin'],
        filter: 'java',
        hue: 20,
        image: 'assets/images/eclipse/eclipse_menu.webp',
        blurb: 'Macro-focused Minecraft Java mod, built for automation and visual clarity.',
    },
    {
        slug: 'mcpvp-stats-tracker',
        title: 'MCPVP Stats Tracker',
        stack: 'Fabric / Java',
        tech: ['Java'],
        filter: 'java',
        hue: 335,
        image: 'assets/images/mcpvp stat tracker mod/click_gui.webp',
        blurb: 'Fabric mod that adds live stat and playtime tracking plus visual and quality-of-life utilities.',
    },
    {
        slug: 'lunar-desktop',
        title: 'Lunar Desktop',
        stack: 'Electron / React / Next.js',
        tech: ['TypeScript', 'React', 'Next.js', 'Supabase'],
        filter: 'web',
        hue: 160,
        image: 'assets/images/lunar_geo/lunar_desktop_app_gui.webp',
        blurb: 'Desktop version of Lunar Script with a stream-proof overlay, full auth and a web dashboard.',
    },
    {
        slug: 'lunar-geoguessr-script',
        title: 'Lunar Script',
        stack: 'JavaScript / Tampermonkey',
        tech: ['JavaScript'],
        filter: 'web',
        hue: 285,
        image: 'assets/images/lunar_geo/lunar_geo_menu.webp',
        blurb: 'Geoguessr utility suite as a userscript, with 45k+ active users.',
    },
    {
        slug: 'lunar-geoguessr-bot',
        title: 'Lunar Geoguessr Bot',
        stack: 'Node.js / Discord.js',
        tech: ['JavaScript', 'Node.js'],
        filter: 'web',
        hue: 235,
        image: 'assets/images/lunar_kawaii_moon_dark_bg.webp',
        blurb: 'Community bot that parses webhook messages to track Geoguessr stats and leaderboards.',
    },
    {
        slug: 'lunar_forum',
        title: 'Lunar Forum',
        stack: 'TypeScript / MongoDB',
        tech: ['TypeScript', 'Node.js', 'MongoDB'],
        filter: 'web',
        hue: 300,
        image: 'assets/images/lunar_forum/lunar_forum_1.webp',
        blurb: 'Full-stack community forum with auth, threads, rich text and real-time updates.',
    },
    {
        slug: 'riot_api',
        title: 'Riot API Lookup',
        stack: 'JavaScript / Web',
        tech: ['JavaScript', 'HTML', 'CSS'],
        filter: 'web',
        hue: 220,
        image: 'assets/images/riot_api/riot_api_2.webp',
        blurb: 'Player stats and match history lookup built on the official Riot Games API.',
    },
    {
        slug: 'mtrx',
        title: 'MTRX WARE',
        stack: 'C# / ImGui',
        tech: ['C#'],
        filter: 'csharp',
        hue: 185,
        image: 'assets/images/mtrx/mtrx_ware_menu_1.webp',
        blurb: 'External CS2 base in C# with an ImGui overlay and a modular feature set.',
    },
    {
        slug: 'straftat',
        title: 'straftat.cc',
        stack: 'C# / Unity',
        tech: ['C#'],
        filter: 'csharp',
        hue: 255,
        image: 'assets/images/straftat/straftat_cc_menu.webp',
        blurb: 'Open source project exploring cheating in Unity and Mono games. 4.1k+ downloads.',
    },
    {
        slug: 'snake',
        title: 'Snake Gambling',
        stack: 'Python / Pygame',
        tech: ['Python'],
        filter: 'python',
        hue: 130,
        image: 'assets/images/python_game/wheel_gambling.webp',
        blurb: 'Classic Snake with a shop, upgrades and a gambling twist.',
    },
];

export const filters = [
    { id: 'all', label: 'All' },
    { id: 'java', label: 'Java' },
    { id: 'web', label: 'Web' },
    { id: 'csharp', label: 'C#' },
    { id: 'python', label: 'Python' },
];

// The inventory. A tool listed here without a project in `tech` above just
// shows its group in the tooltip.
export const stack = [
    { name: 'Java', icon: 'java', group: 'Language' },
    { name: 'Kotlin', icon: 'kotlin', group: 'Language' },
    { name: 'TypeScript', icon: 'typescript', group: 'Language' },
    { name: 'JavaScript', icon: 'javascript', group: 'Language' },
    { name: 'Python', icon: 'python', group: 'Language' },
    { name: 'C#', icon: 'csharp', group: 'Language' },
    { name: 'HTML', icon: 'html', group: 'Language' },
    { name: 'CSS', icon: 'css', group: 'Language' },
    { name: 'React', icon: 'react', group: 'Frontend' },
    { name: 'Next.js', icon: 'nextjs', group: 'Frontend' },
    { name: 'Tailwind', icon: 'tailwind', group: 'Frontend' },
    { name: 'Vite', icon: 'vite', group: 'Frontend' },
    { name: 'Node.js', icon: 'nodejs', group: 'Backend and data' },
    { name: 'Supabase', icon: 'supabase', group: 'Backend and data' },
    { name: 'MySQL', icon: 'mysql', group: 'Backend and data' },
    { name: 'MongoDB', icon: 'mongodb', group: 'Backend and data' },
    { name: 'Git', icon: 'git', group: 'Tools' },
    { name: 'GitHub', icon: 'github', group: 'Tools' },
];

export const songs = [
    {
        title: 'The Devil',
        artist: 'Lieless',
        src: 'assets/music/Lieless_TheDevil/THE_DEVIL_KLICKAUD.mp3',
        art: 'assets/music/Lieless_TheDevil/SoundCloudAud.jpg',
    },
    {
        title: 'Never Ending Story',
        artist: 'Astroraver',
        src: 'assets/music/astroraver_neverendingstory/NEVER_ENDING_STORYastro_raver_bootleg_KLICKAUD.mp3',
        art: 'assets/music/astroraver_neverendingstory/SoundCloudAud(2).jpg',
    },
    {
        title: 'Grim Reaper',
        artist: 'ily',
        src: 'assets/music/ily_grimreaper/grim_reaper_KLICKAUD.mp3',
        art: 'assets/music/ily_grimreaper/SoundCloudAud(1).jpg',
    },
];

export const links = {
    discordId: '1118534787351711834',
    discordName: 'neol1no',
    github: 'https://github.com/neol1no',
    soundcloud: 'https://on.soundcloud.com/8vW3gF5XxXFUZXOKrt',
};

export const SKY_HUE = 285;

// Runs update inside a view transition where that is possible. A skipped
// transition still runs update, so its rejected promises can be ignored.
export function transition(update) {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return Promise.resolve(update());
    }
    const running = document.startViewTransition(update);
    running.ready.catch(() => {});
    return running.finished.catch(() => {});
}
