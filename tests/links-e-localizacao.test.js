import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  montarLinkConfianca,
  montarLinkPerfil,
  montarLinkSolicitacao,
} from '../src/links.js'
import { distanciaKm, linkComoChegar } from '../src/location.js'

const negocio = {
  id: 'mi-glow-nails',
  nome: 'Mi Glow Nails',
  categoria: 'Beleza e estética',
  subcategoria: 'Manicure',
  latitude: null,
  longitude: null,
  endereco: '',
  bairro: '',
  local: 'Russas, CE',
}
const urlAtual =
  'https://clebervieira25.github.io/PertoDaQui-Prototipo/?busca=pizza#explorar'

describe('link direto de perfil', () => {
  it('monta ?negocio=<id> limpo', () => {
    assert.equal(
      montarLinkPerfil(negocio, urlAtual),
      'https://clebervieira25.github.io/PertoDaQui-Prototipo/?negocio=mi-glow-nails',
    )
  })
})

describe('links de WhatsApp', () => {
  it('formulário gera wa.me com os dados e omite opcionais vazios', () => {
    const link = montarLinkSolicitacao(
      {
        nome: 'Borracharia do Zé',
        categoria: 'Automotivo',
        bairro: 'Centro',
        whatsapp: '(88) 99999-0000',
        instagram: '',
        horario: 'Seg a sáb, 8h às 18h',
      },
      '5588993301847',
    )
    assert.ok(link.startsWith('https://wa.me/5588993301847?text='))
    const mensagem = decodeURIComponent(link.split('?text=')[1])
    assert.match(mensagem, /Negócio: Borracharia do Zé/)
    assert.match(mensagem, /Horário: Seg a sáb, 8h às 18h/)
    assert.doesNotMatch(mensagem, /Instagram:/)
  })

  it('reivindicar perfil identifica negócio e link', () => {
    const link = montarLinkConfianca(
      negocio,
      'dono',
      '5588993301847',
      urlAtual,
    )
    const mensagem = decodeURIComponent(link.split('?text=')[1])
    assert.match(mensagem, /Sou o dono deste negócio/)
    assert.match(mensagem, /Negócio: Mi Glow Nails/)
    assert.match(mensagem, /\?negocio=mi-glow-nails/)
  })

  it('avisar erro identifica negócio e link', () => {
    const link = montarLinkConfianca(
      negocio,
      'erro',
      '5588993301847',
      urlAtual,
    )
    const mensagem = decodeURIComponent(link.split('?text=')[1])
    assert.match(mensagem, /informação errada/)
    assert.match(mensagem, /Negócio: Mi Glow Nails/)
  })
})

describe('distância e rota', () => {
  it('distância zero no mesmo ponto e null sem coordenadas', () => {
    const ponto = { latitude: -4.9397, longitude: -37.975 }
    assert.equal(distanciaKm(ponto, ponto), 0)
    assert.equal(distanciaKm(ponto, negocio), null)
  })

  it('ordenação por distância coloca o mais perto primeiro', () => {
    const origem = { latitude: -4.9397, longitude: -37.975 }
    const perto = { nome: 'Perto', latitude: -4.9407, longitude: -37.975 }
    const longe = { nome: 'Longe', latitude: -4.9897, longitude: -37.975 }
    const ordenados = [longe, perto].sort(
      (a, b) => distanciaKm(origem, a) - distanciaKm(origem, b),
    )
    assert.deepEqual(
      ordenados.map((item) => item.nome),
      ['Perto', 'Longe'],
    )
  })

  it('como chegar usa coordenadas ou endereço de Russas', () => {
    const comCoordenadas = linkComoChegar({
      latitude: -4.9397,
      longitude: -37.975,
    })
    assert.match(comCoordenadas, /destination=-4\.9397%2C-37\.975/)
    const semCoordenadas = linkComoChegar(negocio)
    assert.match(decodeURIComponent(semCoordenadas), /Russas/)
  })
})
