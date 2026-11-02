const NOME_BANCO = 'pertodaqui-imagens'
const NOME_ARMAZENAMENTO = 'imagens'

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const requisicao = indexedDB.open(NOME_BANCO, 1)

    requisicao.onupgradeneeded = () => {
      const banco = requisicao.result

      if (!banco.objectStoreNames.contains(NOME_ARMAZENAMENTO)) {
        banco.createObjectStore(NOME_ARMAZENAMENTO)
      }
    }

    requisicao.onsuccess = () => resolve(requisicao.result)
    requisicao.onerror = () => reject(requisicao.error)
  })
}

export async function salvarImagem(id, arquivo) {
  const banco = await abrirBanco()

  return new Promise((resolve, reject) => {
    const transacao = banco.transaction(NOME_ARMAZENAMENTO, 'readwrite')
    transacao.objectStore(NOME_ARMAZENAMENTO).put(arquivo, id)

    transacao.oncomplete = () => {
      banco.close()
      resolve(id)
    }

    transacao.onerror = () => {
      banco.close()
      reject(transacao.error)
    }
  })
}

export async function buscarImagem(id) {
  const banco = await abrirBanco()

  return new Promise((resolve, reject) => {
    const transacao = banco.transaction(NOME_ARMAZENAMENTO, 'readonly')
    const requisicao = transacao.objectStore(NOME_ARMAZENAMENTO).get(id)

    requisicao.onsuccess = () => {
      const arquivo = requisicao.result
      banco.close()
      resolve(arquivo ? URL.createObjectURL(arquivo) : null)
    }

    requisicao.onerror = () => {
      banco.close()
      reject(requisicao.error)
    }
  })
}

export async function removerImagem(id) {
  const banco = await abrirBanco()

  return new Promise((resolve, reject) => {
    const transacao = banco.transaction(NOME_ARMAZENAMENTO, 'readwrite')
    transacao.objectStore(NOME_ARMAZENAMENTO).delete(id)

    transacao.oncomplete = () => {
      banco.close()
      resolve()
    }

    transacao.onerror = () => {
      banco.close()
      reject(transacao.error)
    }
  })
}
