// Run with node src/components/tuneSearch.test.mjs
import { strict as assert } from 'assert'
import { createTuneSearch } from './tuneSearch.mjs'

const bookData = {
  Folio: {
    1: { 'Gånglåt från Äpplebo': '11', "Miss Forbes' Farewell": '26', 'Old Drove Road,  The': '7' },
    2: { 'The Old Drove Road': '28', 'Old Drove Road (The)': '31', 'Theatre (A)': '40' }
  }
}
const search = createTuneSearch({bookData})
const pages = query => search(query).map(row => row.page)

assert.deepEqual(search('Ganglat'), [{
  tune: 'Gånglåt från Äpplebo', book: 'Folio', edition: '1', page: '11',
  key: 'Gånglåt från Äpplebo.Folio.1'
}])
assert.deepEqual(pages('GÅNGLÅT'.normalize('NFD')), ['11'])
assert.deepEqual(pages('miss forbes farewell'), ['26'])
assert.deepEqual(pages('Miss Forbes’ Farewell'), ['26'])
for (const title of ['The old drove road', 'OLD DROVE ROAD, the', 'old drove road (the)']) {
  assert.deepEqual(pages(title), ['7', '28', '31'])
}
assert.deepEqual(pages('Theatre ('), ['40'])
assert.deepEqual(pages('['), [])
assert.deepEqual(pages('.'), [])
assert.deepEqual(pages('  '), [])

const withAliases = createTuneSearch({
  bookData, aliases: { 'The Old Drove Road': ['Alternative title', 'Drove Road'] }
})
assert.deepEqual(withAliases('alternative').map(row => row.tune), ['The Old Drove Road'])
assert.equal(withAliases('Drove Road').length, 3)

const titles = {}
for (let i = 1; i <= 12; i++) titles['Example ' + i] = String(i)
assert.equal(createTuneSearch({bookData: {Book: {1: titles}}})('example').length, 12)
titles['Example 13'] = '13'
assert.deepEqual(createTuneSearch({bookData: {Book: {1: titles}}})('example'), [])

// Normalising "Castle (The)" also finds every title containing "castle".
// Keep exact titles visible when the substring results exceed the limit.
const many = Object.fromEntries(Object.keys(titles).map(name => ['Castle ' + name, titles[name]]))
many['Castle (The)'] = '15'
const common = createTuneSearch({bookData: {Book: {1: many}}})
assert.deepEqual(common('The Castle').map(row => row.page), ['15'])

// The less specific search can exceed the limit for a partial title.
many['The Castle Garden'] = '16'
many['Procession, The (A)'] = '17'
many["Piper's Cottage"] = '18'
for (let i = 1; i <= 13; i++) many['Pipers ' + i] = String(i)
const partial = createTuneSearch({bookData: {Book: {1: many}}})
assert.deepEqual(partial("Piper’s").map(row => row.page), ['18'])
assert.deepEqual(partial('The Procession (A)').map(row => row.page), ['17'])
assert.deepEqual(partial('The Castle G').map(row => row.page), ['16'])
