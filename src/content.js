// All site copy lives here. Edit this file to update the portfolio.

export const profile = {
  name: 'Louie Apolinario',
  role: 'Computer engineer, web developer and 3D artist',
  pitch: 'I build websites, model and animate in 3D, and design and edit graphics, photos and video.',
  availability: 'Taking new projects',
  location: 'Zamboanga City, Philippines',
  // `cutout` (transparent WebP) is shown breaking out of a glow panel; `src` is the plain photo fallback.
  photo: { src: '/me.jpg', cutout: '/me-cutout.webp', alt: 'Louie Apolinario', width: 900, height: 1075 },
  // Shown in the contact chapter. Add yours, e.g.:
  // { label: 'LinkedIn', url: 'https://linkedin.com/in/...' },
  // { label: 'Résumé (PDF)', url: '/resume.pdf' },  (put the file in /public)
  links: [],
  email: 'eiuol.web@gmail.com',
}

// The story, in page order. `id` must match CHAPTERS in src/scene/progress.js.
export const chapters = [
  { id: 'intro', title: profile.name, lede: profile.pitch },
  {
    id: 'graphic', number: '01', nav: 'Graphic', title: 'Graphic design',
    lede: "Posters, social graphics and print layouts. I've designed my church's posters and social posts since 2019.",
  },
  {
    id: 'image', number: '02', nav: 'Photo and video', title: 'Photo and video editing',
    lede: 'I shot and edited portraits, food and events as a freelancer for three years, and I still edit photos and video for church presentations. Try the sliders: they grade the object live.',
  },
  {
    id: 'model', number: '03', nav: '3D', title: '3D modelling and animation',
    lede: 'I model and animate in Blender and design products in Fusion 360. The device in the viewport is FLOSR, my own design. Drag the timeline to explode it, or hide parts from the browser panel.',
  },
  {
    id: 'web', number: '04', nav: 'Web', title: 'Web development',
    lede: "React, plain JavaScript, Tailwind, Supabase and Firebase. This site is an example: the code next to the object is the code that builds it.",
  },
  {
    id: 'ui', number: '05', nav: 'UI and UX', title: 'UI and UX design',
    lede: 'I plan screens around what people are trying to get done, then design and build them myself.',
  },
  { id: 'contact', number: '06', nav: 'About', title: 'About me' },
]

// `chapter` places each project in the story. Optional media (files in /public, paths start with '/'):
//   compare: { before: '/work/x-raw.jpg', after: '/work/x.jpg', alt: '...' }   before/after slider
//   links: [{ label: 'Live site', url: 'https://...' }, { label: 'GitHub', url: 'https://github.com/...' }]
//   image: '/work/x.jpg', alt: '...'   shown on the card and in the case study
//   video: '/work/x.mp4'               case study plays it instead (turntable, walkthrough)
//   gallery: [{ src: '/work/x-2.jpg', alt: '...' }]   extra images under the case study
export const projects = [
  {
    id: 'graphics',
    chapter: 'graphic',
    name: 'Church media',
    title: 'Posters and social graphics',
    summary: 'Posters and social posts for Tugbungan Alliance Church.',
    details:
      'I design the posters and social media graphics for church events and services. I also edit the photos and videos shown during services, and keep the member records in spreadsheets.',
    role: 'Multimedia designer (volunteer)',
    year: '2019 to now',
    outcome: 'Ongoing since 2019',
  },
  {
    id: 'photos',
    chapter: 'image',
    name: 'Freelance photography',
    title: 'Portraits, food and events',
    summary: 'Shooting and editing for clients, from portraits to full event coverage.',
    details:
      'I photographed portraits, food and events for clients, then edited and delivered the final images.',
    role: 'Photographer and photo editor',
    year: '2022 to 2024',
    outcome: 'Shot, edited and delivered start to finish',
  },
  {
    id: 'flosr',
    chapter: 'model',
    name: 'FLOSR',
    title: 'A handheld flossing device, redesigned after testing',
    summary: 'Five parts modelled in Fusion 360. The one turning in the viewport is the real assembly.',
    details:
      'I designed FLOSR in Fusion 360: the floss body, two back covers and two spool covers, built around a clean spool, a dirty spool and DC motors. This is the second revision, reworked after testing the first. The model in the 3D chapter is converted straight from my STEP files.',
    role: 'Product design and CAD',
    year: '2026',
    outcome: 'Second revision after testing',
  },
  // TODO: add renders (image / video / gallery) of your real models.
  {
    id: 'models',
    chapter: 'model',
    name: '3D work',
    title: 'Models, renders and animation',
    summary: 'Models and animation in Blender; parts designed in Fusion 360.',
    details:
      'A selection of my 3D work: modelling and animation in Blender, and part design in Fusion 360. Renders and clips are coming soon.',
    role: '3D modelling and animation',
    year: '2026',
    outcome: 'Blender and Fusion 360',
  },
  {
    id: 'courtwave',
    chapter: 'web',
    name: 'CourtWave',
    title: 'A queue app for pickleball game nights',
    summary: 'A fair queue, bookings, payments, umpires and live scores in one app.',
    details:
      'CourtWave runs open play for pickleball hosts and players. The queue sends whoever has waited longest next and mixes up partners. Hosts post sessions, take bookings and track cash or GCash payments. Volunteer umpires keep score from their own phones through a shared link, and a Live Board shows the courts on a TV at the venue.',
    role: 'Design and development',
    year: '2026',
    outcome: 'Live at courtwave.web.app',
    image: '/work/courtwave.webp',
    alt: 'CourtWave home page: "Catch your wave." next to a live queue card',
    links: [{ label: 'Live site', url: 'https://courtwave.web.app/' }],
  },
  {
    id: 'mr-brew',
    chapter: 'web',
    name: 'Mr. Brew',
    title: 'Website for a tea and coffee house',
    summary: 'Menu, story, coffee cart bookings and gallery for Mr. Brew in Zamboanga City.',
    details:
      'A website for Mr. Brew Tea & Coffee in Tetuan, Zamboanga City. Visitors can browse the full coffee, tea and food menu with prices, read the story behind the brand, see the gallery, find the shop and book the mobile coffee cart for events.',
    role: 'Design and development',
    year: '2026',
    outcome: 'Live at mr-brew.vercel.app',
    image: '/work/mr-brew.webp',
    alt: 'Mr. Brew home page: "Where every cup tells a story" next to a photo of four drinks',
    links: [{ label: 'Live site', url: 'https://mr-brew.vercel.app/' }],
  },
  {
    id: 'q-pass',
    chapter: 'web',
    name: 'Q-Pass',
    title: 'Ticket check-in for church events',
    summary: 'Volunteers sign in with a team passcode and check guests in at the door.',
    details:
      'Q-Pass is a check-in app for church events. Volunteers at the door sign in with their name and a team passcode, then check in the tickets of arriving guests. It has a light and a dark theme.',
    role: 'Design and development',
    year: '2026',
    outcome: 'Live at q-pass-code.vercel.app',
    image: '/work/q-pass.webp',
    alt: 'Q-Pass sign-in screen with name and team passcode fields',
    links: [{ label: 'Live site', url: 'https://q-pass-code.vercel.app/' }],
  },
  {
    id: 'portfolio',
    chapter: 'ui',
    name: 'This portfolio',
    title: 'A portfolio told as a scroll story',
    summary: 'One 3D object that changes with each skill as you scroll.',
    details:
      'I designed and built this site: React, React Three Fiber and plain CSS, deployed on Vercel. The 3D object follows native scrolling instead of taking it over, and every chapter still works without WebGL.',
    role: 'Design and development',
    year: '2026',
    outcome: 'Designed and built solo',
  },
]

// The 3D chapter's model: converted from the Fusion 360 STEP parts by scripts/convert-step.mjs.
// `node` must match the part names in the .glb (the STEP file names).
export const model3d = {
  name: 'FLOSR',
  revision: 'Revision 2',
  file: '/models/flosr.glb',
  parts: [
    { node: 'FLoss Body', label: 'Floss body' },
    { node: 'cover upperback', label: 'Upper back cover' },
    { node: 'lower back cover', label: 'Lower back cover' },
    { node: 'top spool cover', label: 'Top spool cover' },
    { node: 'Lower Spool Cover', label: 'Lower spool cover' },
  ],
}

// A real sequence, shown in the web chapter.
export const process = [
  { title: 'Understand', text: 'Find out who the site or app is for and what they need to get done.' },
  { title: 'Design', text: 'Sketch the screens first, then design them properly before writing any code.' },
  { title: 'Build and ship', text: 'Build it in React or plain JavaScript, connect the data, and keep improving it after launch.' },
]

export const stack = ['React', 'JavaScript', 'Tailwind', 'Supabase', 'Firebase', 'Git', 'Blender', 'Fusion 360', 'Adobe Creative Suite']

export const experience = [
  { title: 'Web developer, 3D artist and editor', org: 'Independent', years: '2026 to now' },
  { title: 'PC and laptop repair', org: 'Commissioned', years: '2025 to now' },
  { title: 'Statistical researcher', org: 'Philippine Statistics Authority', years: '2025' },
  { title: 'Photographer and photo editor', org: 'Freelance', years: '2022 to 2024' },
  { title: 'Multimedia designer', org: 'Tugbungan Alliance Church', years: '2019 to now' },
  { title: 'Event coordinator', org: 'Ever After Events', years: '2019 to now' },
  { title: 'BS Computer Engineering', org: 'Western Mindanao State University', years: '2020 to 2025' },
]

// Short quotes from people you've worked with. Real ones only; the section stays hidden while empty.
// e.g. { text: '...', name: 'Pastor ...', role: 'Tugbungan Alliance Church' }
export const quotes = []

export const about = {
  text: [
    "I'm a computer engineer from Zamboanga City. I finished my degree at Western Mindanao State University in 2025.",
    "Since January 2026 I've been building websites and web apps, and modelling and animating in 3D. Before that, and still alongside it, I've designed posters, edited photos and video, and run events.",
    'That mix is why I care about how something looks and how it works in equal measure.',
  ],
  facts: [
    ['Based in', profile.location],
    ['Degree', 'BS Computer Engineering'],
  ],
}
