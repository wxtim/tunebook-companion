function searchText(title) {
  const literal = title.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[‘’ʼ]/g, "'")
    .trim()
    .replace(/\s+/g, ' ')
  const simple = literal.replace(/'/g, '')
    .replace(/^the /, '')
    .replace(/(, *the| \(the\))(?=$| \()/, '')
  return {literal, simple}
}

// Optional top-level aliases use the printed title as the key, e.g.
// "aliases": { "The Old Drove Road": ["Another name", "One more name"] }
export function createTuneSearch({bookData, aliases = {}}) {
  const index = []
  for (const [book, editions] of Object.entries(bookData)) {
    for (const [edition, tunes] of Object.entries(editions)) {
      for (const [tune, page] of Object.entries(tunes)) {
        const names = Array.isArray(aliases[tune]) ? [tune, ...aliases[tune]] : [tune]
        index.push({
          names: names.map(searchText),
          row: {tune, book, edition, page, key: tune + '.' + book + '.' + edition}
        })
      }
    }
  }

  return function search(query) {
    const {literal, simple} = searchText(query)
    if (!simple) return []

    const literalMatch = ({names}) => names.some(name => name.literal.includes(literal))
    let matches = index.filter(entry =>
      entry.names.some(name => name.simple.includes(simple)) || literalMatch(entry)
    )
    // Keep the 12-row limit. If removing punctuation or "The" made a query
    // too broad, prefer exact titles, then try the more specific spelling.
    if (matches.length > 12) {
      const exact = matches.filter(({names}) => names.some(name => name.simple === simple))
      matches = exact.length ? exact : matches.filter(literalMatch)
    }
    return matches.length > 12 ? [] : matches.map(({row}) => row)
  }
}
