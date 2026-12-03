/* Produtos de revenda guardados no aparelho ("produto-revenda:<id>"). Lidos pelo Estoque, */
/* que os edita, e pelo Painel, que leva a venda prevista para a DRE (Issue #109).        */
import { lerComFallback, listarComFallback } from "./armazenamento.js";

export async function lerProdutosRevenda() {
  const chaves = await listarComFallback("produto-revenda:");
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
  return lidos.filter(Boolean).sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
}
