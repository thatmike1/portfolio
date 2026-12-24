import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  // the router puts a fresh page at its top once it has hydrated. somebody on a slow
  // phone is already reading by then, and the page's smooth scrolling made it a glide
  // all the way back up: a page that has been scrolled before that is left where it is
  let landed = false
  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: () => {
      const first = !landed
      landed = true
      return !(first && typeof window !== 'undefined' && window.scrollY > 0)
    },
    // and a new page starts at its top, it doesn't travel there
    scrollRestorationBehavior: 'instant',
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
  })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
