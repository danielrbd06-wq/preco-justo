/* Produtos de revenda guardados no aparelho ("produto-revenda:<id>"). Lidos pelo Estoque, */
/* que os edita, e pelo Painel, que leva a venda prevista para a DRE (Issue #109).        */
import { lerComFallback, listarComFallback } from "./armazenamento.js";

async function lerTodos(prefixo) {
  const chaves = await listarComFallback(prefixo);
  const lidos = await Promise.all(
    chaves.map(async (k) => {
      const v = await lerComFallback(k);
      try {
        return v ? JSON.parse(v) : null;
      } catch {
        return null;
      }
    }),
  );
  return lidos.filter(Boolean);
}

/* Movimentações do Estoque ("movimento-estoque:<id>"): entradas e saídas, com data. */
export async function lerMovimentosEstoque() {
  return lerTodos("movimento-estoque:");
}

export async function lerProdutosRevenda() {
  const lidos = await lerTodos("produto-revenda:");
  return lidos.sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
}
