// Everything that lists projects reads from here: the work lists, the
// preview, the "05 / 10" numbers and the "next project" links.
//
// To add a project: copy a page in projects/, then add an entry below with
// the same slug as the file name. image may be null until a screenshot
// exists; a dotted placeholder shows instead.

export const projects = [
    {
        slug: 'linya',
        title: 'Linya',
        stack: 'Tauri / TypeScript / Rust',
        image: 'assets/images/linya/poster.webp',
        blurb: 'Synced lyrics on your Windows desktop for whatever is playing, with 11 styles and word-by-word highlighting.',
    },
    {
        slug: 'lumen-client',
        title: 'Lumen Client',
        stack: 'Java / Fabric / Tauri',
        image: 'assets/images/lumen/menu.webp',
        blurb: 'Minecraft 26.1 and 26.4 client with a ton of SkyBlock modules, a custom menu, a HUD editor, cloud configs, and its own launcher and dashboard.',
    },
    {
        slug: 'lunar-desktop',
        title: 'Lunar Desktop',
        stack: 'Electron / React / Next.js',
        image: 'assets/images/lunar_geo/lunar_desktop_dashboard.webp',
        blurb: 'Desktop version of Lunar Script with a stream-proof overlay, full auth and a web dashboard.',
    },
    {
        slug: 'lunar-geoguessr-script',
        title: 'Lunar Script',
        stack: 'JavaScript / Tampermonkey',
        image: 'assets/images/lunar_geo/lunar_script_v4.webp',
        blurb: 'Geoguessr utility suite as a userscript, with 45k+ active users.',
    },
    {
        slug: 'l-ftp',
        title: 'L-FTP',
        stack: 'Tauri / React / Rust',
        image: 'assets/images/lftp/main.webp',
        blurb: 'Open-source FTP and FTPS desktop client with two panes, a transfer queue, an FTP console and a local terminal.',
    },
    {
        slug: 'eclipse-client',
        title: 'Eclipse Client',
        stack: 'Java / Fabric',
        image: 'assets/images/eclipse_client/gui_1.webp',
        blurb: '1.21.11 hybrid and macro client with a NanoVG UI and visual-first ghost-hacking modules.',
    },
    {
        slug: 'mcpvp-stats-tracker',
        title: 'MCPVP Stats Tracker',
        stack: 'Fabric / Java',
        image: 'assets/images/mcpvp stat tracker mod/click_gui.webp',
        blurb: 'Fabric mod that adds live stat and playtime tracking plus visual and quality-of-life utilities.',
    },
    {
        slug: 'riot_api',
        title: 'Riot API Lookup',
        stack: 'JavaScript / Web',
        image: 'assets/images/riot_api/riot_api_2.webp',
        blurb: 'Player stats and match history lookup built on the official Riot Games API.',
    },
    {
        slug: 'yokay-cs2',
        title: 'Yokay',
        stack: 'C++ / DirectX 11 / ImGui',
        image: 'assets/images/yokay/esp_ingame.webp',
        blurb: 'Direct3D 11 overlay and loader for local CS2 practice sessions, with player visuals, a radar, grenade trajectories and an ImGui menu.',
    },
    {
        slug: 'straftat',
        title: 'straftat.cc',
        stack: 'C# / Unity',
        image: 'assets/images/straftat/straftat_cc_menu.webp',
        blurb: 'Open source project exploring cheating in Unity and Mono games. 4.1k+ downloads.',
    },
];

// The stack tiles and the ticker.
export const stack = [
    { name: 'Java', icon: 'java', group: 'Language' },
    { name: 'Kotlin', icon: 'kotlin', group: 'Language' },
    { name: 'TypeScript', icon: 'typescript', group: 'Language' },
    { name: 'JavaScript', icon: 'javascript', group: 'Language' },
    { name: 'Python', icon: 'python', group: 'Language' },
    { name: 'C#', icon: 'csharp', group: 'Language' },
    { name: 'C++', icon: 'cpp', group: 'Language' },
    { name: 'Rust', icon: 'rust', group: 'Language' },
    { name: 'HTML', icon: 'html', group: 'Language' },
    { name: 'CSS', icon: 'css', group: 'Language' },
    { name: 'React', icon: 'react', group: 'Frontend' },
    { name: 'Next.js', icon: 'nextjs', group: 'Frontend' },
    { name: 'Tailwind', icon: 'tailwind', group: 'Frontend' },
    { name: 'Vite', icon: 'vite', group: 'Frontend' },
    { name: 'Tauri', icon: 'tauri', group: 'Desktop' },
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
