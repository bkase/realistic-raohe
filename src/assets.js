// The standalone build embeds the same local assets as data URLs.
export function asset(path) {
  return globalThis.RAOHE_ASSETS?.[path] ?? import.meta.env.BASE_URL + path
}
