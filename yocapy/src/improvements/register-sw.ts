/**
 * Registers the offline service worker. Call once on the client, for example
 * in the root route's useEffect. It does nothing during SSR, in unsupported
 * browsers and on localhost (so dev HMR isn't cached).
 */
export function registerServiceWorker(path = "/sw.js") {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(path, { scope: "/" }).catch(() => {
      /* offline support is a bonus; never break the app */
    });
  });
}
