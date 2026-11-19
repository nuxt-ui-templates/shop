let codes: Set<string> | undefined

// The locale code of every market, like `de-de`, which prefixes the paths of every market but the default one
export const getMarketCodes = () => codes ??= new Set(useRuntimeConfig().public.i18n.locales.map(locale => (locale as { code: string }).code))
