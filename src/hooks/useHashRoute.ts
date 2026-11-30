import { useEffect, useState } from 'react'
import { routeFromHash, type RouteId } from '../lib/routes'

export function useHashRoute(): RouteId {
  const [route, setRoute] = useState<RouteId>(() =>
    routeFromHash(window.location.hash),
  )

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(routeFromHash(window.location.hash))
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  return route
}
