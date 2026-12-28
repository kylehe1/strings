import { useSyncExternalStore } from 'react'

const subs = new Set<() => void>()
addEventListener('popstate', () => subs.forEach((f) => f()))
export const go = (to: string, replace = false) => {
  history[replace ? 'replaceState' : 'pushState'](null, '', to)
  subs.forEach((f) => f())
  scrollTo(0, 0)
}
const read = () => location.pathname + location.search
export const useRoute = () => {
  const url = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, read)
  const [path, search = ''] = url.split('?')
  return { path: path.replace(/\/+$/, '') || '/', query: new URLSearchParams(search) }
}
