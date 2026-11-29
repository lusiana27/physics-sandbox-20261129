// Materials: what a spawned part is made of. Density sets the weight,
// restitution how bouncy it is, friction how it slides, and each material
// has its own look so the player can read a structure at a glance.
export const MATERIALS = {
  steel: {
    label: 'Steel',
    density: 2.4,
    restitution: 0.35,
    friction: 0.45,
    fill: '#9fb4c8',
    edge: '#5d7488',
    stripe: '#c7d6e2',
  },
  wood: {
    label: 'Wood',
    density: 1.0,
    restitution: 0.15,
    friction: 0.7,
    fill: '#c08a4a',
    edge: '#7d5527',
    stripe: '#e0aa68',
  },
  rubber: {
    label: 'Rubber',
    density: 0.9,
    restitution: 0.82,
    friction: 0.9,
    fill: '#e05252',
    edge: '#8f2b2b',
    stripe: '#ff8a80',
  },
  ice: {
    label: 'Ice',
    density: 0.8,
    restitution: 0.25,
    friction: 0.05,
    fill: '#a8e6f0',
    edge: '#5fa8bd',
    stripe: '#e6fbff',
  },
  stone: {
    label: 'Stone',
    density: 3.2,
    restitution: 0.05,
    friction: 0.85,
    fill: '#8d8d96',
    edge: '#55555e',
    stripe: '#b5b5bf',
  },
  target: {
    label: 'Target',
    density: 0.8,
    restitution: 0.2,
    friction: 0.5,
    fill: '#ff5a4e',
    edge: '#a82a20',
    stripe: '#ffb3ad',
  },
};

export const MATERIAL_ORDER = ['wood', 'steel', 'rubber', 'ice', 'stone'];

export function materialOf(name) {
  return MATERIALS[name] ?? MATERIALS.wood;
}
