import { TOOLS, TOOL_BY_ID, type ToolId } from './catalog'

export type RouteId = 'home' | ToolId

export const HOME_TITLE = 'ZeroPDF · herramientas PDF gratis'

function normalizeHash(hash: string): string {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '').toLowerCase()
  return path || '/'
}

export function routeFromHash(hash: string): RouteId {
  const path = normalizeHash(hash)
  const tool = TOOLS.find(
    (candidate) => candidate.path.replace(/^#/, '') === path,
  )
  return tool?.id ?? 'home'
}

export function titleForRoute(route: RouteId): string {
  return route === 'home' ? HOME_TITLE : TOOL_BY_ID[route].documentTitle
}
