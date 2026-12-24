// Site copy. The data the admin edits (profile, projects, 3D page, photo reel, experience, quotes,
// tools, About text) lives in content.json; api/_content.js says what each field may hold.
// Page order, Louie's lines, map places and the process steps stay hand-written here.
import data from './content.json' with { type: 'json' }

export const { profile, projects, models3d, reel, experience, quotes, tools } = data

// The pages of the folder, in order. `intro` is the cover; each other `id` is that page's URL hash (#web).
export const chapters = [
  { id: 'intro', title: profile.name, lede: profile.pitch },
  {
    id: 'graphic', number: '01', nav: 'Graphic', title: 'Graphic design',
    lede: "Posters, social graphics and print layouts. I've designed my church's posters and social posts since 2019.",
  },
  {
    id: 'image', number: '02', nav: 'Photo and video', title: 'Photo and video editing',
    lede: 'I shot and edited portraits, food and events as a freelancer for three years, and I still edit photos and video for church presentations.',
  },
  {
    id: 'model', number: '03', nav: '3D', title: '3D modelling and animation',
    lede: 'I model and animate in Blender and design products in Fusion 360. Take apart FLOSR, a dental device I designed for a client, or spin the McLaren I modelled in Blender.',
  },
  {
    id: 'web', number: '04', nav: 'Web', title: 'Web development',
    lede: 'Websites, web apps and an Android app. Pick one to see what it does and what it runs on.',
  },
  { id: 'contact', number: '05', nav: 'About', title: 'About me' },
]

// The map's landmark for each page (Map.jsx draws them).
export const places = { graphic: 'Design studio', image: 'Photo shop', model: 'Workshop', web: 'Server tower', contact: "Louie's house" }

// What the pixel guide says on each page. Drafts: edit freely. (The 3D page talks through each project in models3d.)
export const guide = {
  graphic: "Hi, I'm Louie. I'll show you around. Scroll, swipe or press → to turn the pages. First up: posters and social graphics.",
  // On the graphic page he waits at the side; this is what he says after you deselect a poster.
  graphicPick: "Click any poster and I'll walk over and tell you about it.",
  movePick: 'Click where you want me to go. Esc cancels.',
  image: 'My photo and video work. Flip through the photos on the camera, or play a clip from the timeline.',
  web: 'Click a project in this list to open it in the window. The tabs above switch between websites, web apps and apps.',
  // When a project is picked on the web page he walks to the panel and adds these.
  webPick: 'What it runs on and what it does are in this panel.',
  webLive: 'Open site, up top, shows the live one.',
  contact: "That's the real me. Send a message if you'd like to work together.",
}

// The photo and video page: photos show on the camera's screen, videos sit on the timeline under it.
// Files go in /public (paths start with '/'). Both stay as placeholders while empty.

// A real sequence, shown in the web chapter.
export const process = [
  { title: 'Understand', text: 'Find out who the site or app is for and what they need to get done.' },
  { title: 'Design', text: 'Sketch the screens first, then design them properly before writing any code.' },
  { title: 'Build and ship', text: 'Build it in React or plain JavaScript, connect the data, and keep improving it after launch.' },
]

export const about = {
  text: data.about.text,
  facts: [
    ['Based in', profile.location],
    ['Education', 'BS Computer Engineering, Western Mindanao State University, 2025'],
    ['Status', profile.availability],
  ],
}
