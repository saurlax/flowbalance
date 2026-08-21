import * as React from "react"

const MOBILE_BREAKPOINT = 768

export function useIsMobile() {
  return React.useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== "function") return () => undefined
      const query = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => typeof window.matchMedia === "function" && window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`).matches,
    () => false,
  )
}
