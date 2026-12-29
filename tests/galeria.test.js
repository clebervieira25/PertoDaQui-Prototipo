import test from 'node:test'
import assert from 'node:assert/strict'
import { imagensDoPerfil } from '../src/galeria.js'

test('galeria aceita principal e no máximo 4 extras', () => {
  assert.deepEqual(
    imagensDoPerfil({
      principal: 'principal.jpg',
      galeria: [
        'principal.jpg',
        'extra-1.jpg',
        'extra-2.jpg',
        'extra-3.jpg',
        'extra-4.jpg',
        'extra-5.jpg',
        'extra-1.jpg',
      ],
    }),
    [
      'principal.jpg',
      'extra-1.jpg',
      'extra-2.jpg',
      'extra-3.jpg',
      'extra-4.jpg',
    ],
  )
})

test('galeria só com extras mantém a principal separada', () => {
  assert.deepEqual(
    imagensDoPerfil({
      principal: 'logo.jpg',
      galeria: ['foto.jpg', 'arte.jpg'],
    }),
    ['logo.jpg', 'foto.jpg', 'arte.jpg'],
  )
})
