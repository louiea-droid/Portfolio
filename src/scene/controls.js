// Shared, mutable state between chapter controls (HTML) and the 3D scene.
// Mutate in place; never reassign. The scene reads these every frame.

// Photo chapter sliders. hue: degrees -180..180; contrast/exposure 0.5..1.5; blend 0..1 (layer spread).
export const grade = { hue: 0, contrast: 1, exposure: 1, blend: 0 }

// 3D chapter keyframe timeline. null = idle turntable, else scrub position 0..1.
export const timeline = { frame: null }

// Setters, so components don't mutate module state directly (react-hooks/immutability).
export const setGrade = (key, v) => { grade[key] = v }
export const setFrame = (v) => { timeline.frame = v }

// 3D chapter browser panel: which part is hovered, which are hidden (by node name).
export const assembly = { hover: null, hidden: {} }
export const setPartHover = (name) => { assembly.hover = name }
export const setPartHidden = (name, hidden) => { assembly.hidden[name] = hidden }
