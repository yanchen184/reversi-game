const files = import.meta.glob('../assets/avatars/*.webp', { eager: true, query: '?url', import: 'default' });

const PORTRAITS = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -'.webp'.length), url]),
);

/** Portrait URL for an opponent id, or null when no art exists. */
export function portraitUrl(id) {
  return PORTRAITS[id] ?? null;
}
