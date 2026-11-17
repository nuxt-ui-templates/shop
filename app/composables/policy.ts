export const usePolicies = () => {
  const { params: localization } = useLocalization()

  return useStorefrontData(localizedKey('policies'), `#graphql
    query FetchPolicies($language: LanguageCode, $country: CountryCode)
    @inContext(language: $language, country: $country) {
      shop {
        ...ShopPoliciesFields
      }
    }
  `, {
    variables: localization,
    transform: data => flattenPolicies(data?.shop),
    cache: 'long'
  })
}

const entities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: '\'',
  nbsp: ' ',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  ndash: '–',
  mdash: '—',
  hellip: '…'
}

/**
 * Turns the HTML body of a policy into a plain text excerpt for the policies list
 */
export function policyExcerpt(html?: string | null, length = 240) {
  const text = (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&([a-z]+);/gi, (match, name: string) => entities[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim()

  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text
}
