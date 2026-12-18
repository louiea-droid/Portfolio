// Shared, mutable state between the 3D room's fallback viewport controls (HTML) and anything reading them.
// Mutate in place through the setters; never reassign.

// Keyframe timeline. null = idle, else scrub position 0..1.
export const timeline = { frame: null }
export const setFrame = (v) => { timeline.frame = v }

// Browser panel: which part is hovered, which are hidden (by node name).
export const assembly = { hover: null, hidden: {} }
export const setPartHover = (name) => { assembly.hover = name }
export const setPartHidden = (name, hidden) => { assembly.hidden[name] = hidden }
