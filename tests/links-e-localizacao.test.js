import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  cepValido,
  formatarCep,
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
  it('formulário gera wa.me com endereço completo, CEP e omite opcionais vazios', () => {
    const link = montarLinkSolicitacao(
      {
        nome: 'Borracharia do Zé',
        categoria: 'Automotivo',
        subcategoria: 'Borracharia',
        rua: 'Rua Coronel José Saboia',
        numero: '123',
        complemento: 'Em frente à praça',
        bairro: 'Centro',
        cep: '62900000',
        whatsapp: '(88) 99999-0000',
        instagram: '',
        horario: 'Seg a sáb, 8h às 18h',
        temImagem: true,
      },
      '5588993301847',
    )
    assert.ok(link.startsWith('https://wa.me/5588993301847?text='))
    const mensagem = decodeURIComponent(link.split('?text=')[1])
    assert.match(mensagem, /Negócio: Borracharia do Zé/)
    assert.match(mensagem, /Categoria: Automotivo\nSubcategoria: Borracharia\n/)
    assert.match(
      mensagem,
      /Endereço: Rua Coronel José Saboia, nº 123, Em frente à praça/,
    )
    assert.match(mensagem, /Bairro: Centro/)
    assert.match(mensagem, /CEP: 62900-000 — Russas\/CE/)
    assert.match(mensagem, /Horário: Seg a sáb, 8h às 18h/)
    assert.match(mensagem, /anexar a imagem principal\/logo/)
    assert.doesNotMatch(mensagem, /Instagram:/)
  })

  it('formulário aceita número S/N e sem complemento nem imagem escolhida', () => {
    const link = montarLinkSolicitacao(
      {
        nome: 'Loja da Ana',
        categoria: 'Comércio',
        rua: 'Avenida Dom Lino',
        numero: 'S/N',
        complemento: '',
        bairro: 'Várzea Alegre',
        cep: '62900-123',
        whatsapp: '(88) 98888-0000',
        instagram: '@lojadaana',
        horario: '',
      },
      '5588993301847',
    )
    const mensagem = decodeURIComponent(link.split('?text=')[1])
    assert.match(mensagem, /Endereço: Avenida Dom Lino, nº S\/N\n/)
    assert.match(mensagem, /CEP: 62900-123 — Russas\/CE/)
    assert.match(mensagem, /Instagram: @lojadaana/)
    assert.doesNotMatch(mensagem, /Horário:/)
  })

  it('máscara e validação de CEP', () => {
    assert.equal(formatarCep('62900000'), '62900-000')
    assert.equal(formatarCep('62900'), '62900')
    assert.equal(formatarCep('6290'), '6290')
    assert.equal(formatarCep('62.900-000'), '62900-000')
    assert.equal(cepValido('62900-000'), true)
    assert.equal(cepValido('6290000'), false)
    assert.equal(cepValido(''), false)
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

  it('pedir correção ou exclusão identifica negócio e link', () => {
    const link = montarLinkConfianca(
      negocio,
      'correcao',
      '5588993301847',
      urlAtual,
    )
    const mensagem = decodeURIComponent(link.split('?text=')[1])
    assert.match(mensagem, /correção ou a exclusão/)
    assert.match(mensagem, /Categoria: Beleza e estética/)
    assert.match(mensagem, /\?negocio=mi-glow-nails/)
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
