/* Página nova para testes (Issue #74): abrir o app por /?novo apaga o que  */
/* ele guardou neste aparelho e começa do zero. Serve para a rodada de       */
/* validação, quando várias pessoas testam no mesmo celular.                 */
import { apagarTodosOsDados } from "./armazenamento.js";

const PARAMETRO_SESSAO_NOVA = "novo";

function pedeSessaoNova(endereco) {
  return new URL(endereco).searchParams.has(PARAMETRO_SESSAO_NOVA);
}

function enderecoSemSessaoNova(endereco) {
  const url = new URL(endereco);
  url.searchParams.delete(PARAMETRO_SESSAO_NOVA);
  return url.pathname + url.search + url.hash;
}

/* Tira o ?novo do endereço antes de apagar: recarregar a página depois não */
/* apaga de novo o que a pessoa já fez.                                     */
export async function prepararSessaoNova(win = window) {
  if (!pedeSessaoNova(win.location.href)) return false;
  win.history.replaceState(null, "", enderecoSemSessaoNova(win.location.href));
  await apagarTodosOsDados();
  return true;
}
