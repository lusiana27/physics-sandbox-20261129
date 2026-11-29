// Tools: what the player picks from the toolbar. Each tool knows its key,
// label, hint, and how to spawn or act at the cursor. Spawn size follows
// the mouse wheel; drag sets a plank's angle.
export const TOOLS = [
  { id: 'ball', key: '1', label: 'Steel Ball', icon: '●', hint: 'Click to drop a heavy steel ball' },
  { id: 'crate', key: '2', label: 'Wood Crate', icon: '▣', hint: 'Click to drop a wood crate' },
  { id: 'plank', key: '3', label: 'Plank', icon: '▬', hint: 'Drag to lay a plank at any angle' },
  { id: 'wheel', key: '4', label: 'Wheel', icon: '◉', hint: 'Click to drop a big rolling wheel' },
  { id: 'balloon', key: '5', label: 'Balloon', icon: '○', hint: 'Click to release a floating balloon' },
  { id: 'bomb', key: '6', label: 'Bomb', icon: '✹', hint: 'Click to plant a bomb — it blows in 0.8s' },
  { id: 'grab', key: '7', label: 'Grab', icon: '✋', hint: 'Drag bodies around, fling them' },
  { id: 'pin', key: '8', label: 'Pin / Nail', icon: '📌', hint: 'Click a body to nail it in place (click again to free it)' },
  { id: 'erase', key: '9', label: 'Eraser', icon: '⌫', hint: 'Click a body to remove it' },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) || TOOLS[0];
}

export function toolByKey(key) {
  return TOOLS.find((t) => t.key === key) || null;
}
