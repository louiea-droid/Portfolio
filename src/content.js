// All site copy lives here. Edit this file to update the portfolio.

export const profile = {
  name: 'Louie Apolinario',
  role: 'Computer engineer, web developer and 3D artist',
  pitch: 'I build websites, model and animate in 3D, and design and edit graphics, photos and video.',
  availability: 'Taking new projects',
  location: 'Zamboanga City, Philippines',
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
    id: 'graphic', number: '01', title: 'Graphic design',
    lede: "Posters, social graphics and print layouts. I've made my church's weekly material since 2019, so I'm used to deadlines that don't move.",
  },
  {
    id: 'image', number: '02', title: 'Photo and video editing',
    lede: 'I shot and edited portraits, food and events as a freelancer for three years, and I still cut video for church services. Try the sliders: they grade the object live.',
  },
  {
    id: 'model', number: '03', title: '3D modelling and animation',
    lede: 'I model and animate in Blender and design parts in Fusion 360. Drag the timeline to play the keyframes yourself.',
  },
  {
    id: 'web', number: '04', title: 'Web development',
    lede: "React, plain JavaScript, Tailwind, Supabase and Firebase. This site is an example: the code next to the object is the code that builds it.",
  },
  {
    id: 'ui', number: '05', title: 'UI and UX design',
    lede: 'I plan screens around what people are trying to get done, then build them and test them in a real browser.',
  },
  { id: 'contact', number: '06', title: 'About me' },
]

// `chapter` places each project in the story. Optional media (files in /public, paths start with '/'):
//   image: '/work/x.jpg', alt: '...'   shown on the card and in the case study
//   video: '/work/x.mp4'               case study plays it instead (turntable, walkthrough)
//   gallery: [{ src: '/work/x-2.jpg', alt: '...' }]   extra images under the case study
export const projects = [
  {
    id: 'graphics',
    chapter: 'graphic',
    name: 'Church media',
    title: 'Posters and social graphics',
    summary: 'Weekly posters and social posts for Tugbungan Alliance Church.',
    details:
      'I design the posters and social media graphics for church events and services, and keep the member records in spreadsheets. Most pieces go from brief to posted within a few days.',
    role: 'Multimedia designer (volunteer)',
    year: '2019 to now',
    outcome: 'Six years of weekly material',
  },
  {
    id: 'photos',
    chapter: 'image',
    name: 'Freelance photography',
    title: 'Portraits, food and events',
    summary: 'Shooting and editing for clients, from portraits to full event coverage.',
    details:
      'I photographed portraits, food and events for private clients, then edited and delivered the final sets: colour, retouching and cropping for print and social.',
    role: 'Photographer and photo editor',
    year: '2022 to 2024',
    outcome: 'Shot, edited and delivered start to finish',
  },
  // TODO: add renders (image / video / gallery) of your real models.
  {
    id: 'models',
    chapter: 'model',
    name: '3D work',
    title: 'Models, renders and animation',
    summary: 'Modelled, lit, animated and rendered in Blender; mechanical parts in Fusion 360.',
    details:
      'A selection of my 3D work. Each piece starts as a rough blockout, then goes through modelling, materials, lighting, animation and a final render.',
    role: '3D modelling and animation',
    year: '2026',
    outcome: 'Blender and Fusion 360',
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

// A real sequence, shown in the web chapter.
export const process = [
  { title: 'Understand', text: 'Find out who the site or app is for and what they need to get done.' },
  { title: 'Design', text: 'Sketch the screens, then design them properly and check them with real people.' },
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

export const about = {
  text: [
    "I'm a computer engineer from Zamboanga City. I finished my degree at Western Mindanao State University in 2025.",
    "For the past 11 months I've been building websites and web apps, and modelling and animating in 3D. Before that, and still alongside it, I've designed posters, edited photos and video, and run events.",
    'That mix is why I care about how something looks and how it works in equal measure.',
  ],
  facts: [
    ['Based in', profile.location],
    ['Degree', 'BS Computer Engineering'],
  ],
}
