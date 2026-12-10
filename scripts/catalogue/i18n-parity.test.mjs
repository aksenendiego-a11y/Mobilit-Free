import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as core from '../../frontend/src/lib/i18n-core.js'
import { INSTR_LANGS } from '../../frontend/src/lib/i18n-core.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
// Free Mobility test catalogue (291 exercises from the owner's video list): only
// pt/pt-BR carry catalogue text; every other language falls back to English.
const id = '20001'
const sources = fs.readdirSync(path.join(root, 'catalogue/exercises'))
  .filter(file => /^\d{4,5}\.json$/.test(file))
  .map(file => JSON.parse(fs.readFileSync(path.join(root, 'catalogue/exercises', file), 'utf8')))
  .filter(exercise => !exercise.variantOf)
const ptRows = JSON.parse(fs.readFileSync(path.join(root, 'catalogue/i18n/pt-BR.json'), 'utf8'))
const italianRows = JSON.parse(fs.readFileSync(path.join(root, 'catalogue/i18n/it.json'), 'utf8'))

test('pt-BR catalogue stays aligned and untranslated details fall back to English', async () => {
  const [ptDesc, enDesc, ptInstr, enInstr] = await Promise.all([
    import(pathToFileURL(path.join(root, 'frontend/src/exercise-desc/pt-BR.js'))),
    import(pathToFileURL(path.join(root, 'frontend/src/exercise-desc/en.js'))),
    import(pathToFileURL(path.join(root, 'frontend/src/instr/pt-BR.js'))),
    import(pathToFileURL(path.join(root, 'frontend/src/instr/en.js'))),
  ])

  assert.equal(Object.keys(ptRows).length, sources.length)
  assert.equal(Object.keys(italianRows).length, 0)
  for (const source of sources) {
    const row = ptRows[source.id]
    assert.ok(row?.description, `${source.id}: missing pt-BR description`)
    assert.deepEqual(row.instructions, ptInstr.default[source.id], `${source.id}: generated instruction mismatch`)
    assert.equal(row.description, ptDesc.default[source.id], `${source.id}: generated description mismatch`)
  }
  assert.ok(INSTR_LANGS.includes('pt-BR'))
  assert.ok(!INSTR_LANGS.includes('it'))

  core._setLangState('pt-BR', {}, ptInstr.default, null)
  core._setDetails(enInstr.default, enDesc.default, ptDesc.default, 'pt-BR')
  assert.equal(core.descFor({ id }), ptRows[id].description)
  assert.deepEqual(core.instrFor({ id }), ptRows[id].instructions)

  core._setLangState('it', {}, null, null)
  core._setDetails(enInstr.default, enDesc.default, null, 'it')
  assert.equal(core.descFor({ id }), enDesc.default[id])
  assert.deepEqual(core.instrFor({ id }), enInstr.default[id])

  core._setLangState('en', {}, null, null)
})
