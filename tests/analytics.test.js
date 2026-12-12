import test from 'node:test'
import assert from 'node:assert/strict'
import { montarPayloadUmami } from '../src/analytics.js'

const contexto = {
  hostname: 'clebervieira25.github.io',
  url: '/PertoDaQui-Prototipo/',
  title: 'PertoDaqui | Russas-CE',
  language: 'pt-BR',
  screen: '390x844',
  referrer: 'https://www.instagram.com/',
}

test('visita vai como pageview: sem name e sem data', () => {
  const corpo = montarPayloadUmami('id-do-site', null, null, contexto)
  assert.equal(corpo.type, 'event')
  assert.equal(corpo.payload.website, 'id-do-site')
  assert.equal(corpo.payload.hostname, 'clebervieira25.github.io')
  assert.equal(corpo.payload.url, '/PertoDaQui-Prototipo/')
  assert.equal(corpo.payload.title, 'PertoDaqui | Russas-CE')
  assert.equal(corpo.payload.language, 'pt-BR')
  assert.equal(corpo.payload.screen, '390x844')
  assert.equal(corpo.payload.referrer, 'https://www.instagram.com/')
  assert.ok(!('name' in corpo.payload))
  assert.ok(!('data' in corpo.payload))
})

test('evento personalizado leva name, data limpa e o mesmo contexto', () => {
  const corpo = montarPayloadUmami(
    'id-do-site',
    'busca',
    { termo: 'manicure', resultados: 2, segredo: 'não pode sair' },
    contexto,
  )
  assert.equal(corpo.payload.name, 'busca')
  assert.deepEqual(corpo.payload.data, { termo: 'manicure', resultados: 2 })
  assert.equal(corpo.payload.hostname, 'clebervieira25.github.io')
  assert.equal(corpo.payload.screen, '390x844')
})
