/** User prefs persisted in localStorage: favorite tools + recently used. */

const FAV_KEY = 'toolbox.favorites'
const RECENT_KEY = 'toolbox.recents'
const RECENT_MAX = 8

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

function write(key: string, ids: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(ids))
  } catch {
    /* storage full / disabled — ignore */
  }
}

export function getFavorites(): string[] {
  return read(FAV_KEY)
}

export function isFavorite(id: string): boolean {
  return read(FAV_KEY).includes(id)
}

/** Toggle a favorite and return the new full list. */
export function toggleFavorite(id: string): string[] {
  const cur = read(FAV_KEY)
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
  write(FAV_KEY, next)
  return next
}

export function getRecents(): string[] {
  return read(RECENT_KEY)
}

/** Move a tool to the front of the recents list (deduped, capped). */
export function recordRecent(id: string): void {
  const cur = read(RECENT_KEY).filter((x) => x !== id)
  write(RECENT_KEY, [id, ...cur].slice(0, RECENT_MAX))
}
