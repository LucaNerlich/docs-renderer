import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pageDataFileName } from './page-data-path.ts'

test('pageDataFileName maps routes onto _page-data JSON paths', () => {
  assert.equal(pageDataFileName('/'), '_page-data/index.json')
  assert.equal(pageDataFileName('/algebra/fractions/'), '_page-data/algebra/fractions.json')
  assert.equal(pageDataFileName('demos/islands'), '_page-data/demos/islands.json')
})
