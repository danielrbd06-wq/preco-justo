/* Página nova para testes (Issue #74): abrir o app por /?novo começa do zero. */
/* Proteção dos dados (Issue #80): se o aparelho já tem dados de um negócio,   */
/* o app pergunta antes de apagar. /?novo=demo apaga sem perguntar, para os    */
/* celulares de demonstração, em que várias pessoas testam no mesmo aparelho.  */
import { apagarTodosOsDados } from "./armazenamento.js";
import { chavesDoApp } from "./termos.js";

const PARAMETRO_SESSAO_NOVA = "novo";
const VALOR_DEMONSTRACAO = "demo";

/* O que cada chave guarda no aparelho (cópia local de `armazenamento.js`). */
/* Aceite dos termos, tema, modo e data da última cópia não são dados do    */
/* negócio: sozinhos, não justificam a pergunta.                            */
const PREFIXO_CACHE_LOCAL = "preco-justo:cache-local:";
const PREFIXOS_DADOS_NEGOCIO = [
  "negocio:",
  "servicos:",
  "fechamento:",
  "produto-revenda:",
  "movimento-estoque:",
  "observatorio:",
  "painel:",
  "rascunho:",
];

export function temDadosDoNegocio(chaves) {
  return chavesDoApp(chaves).some((chave) => {
    if (!chave.startsWith(PREFIXO_CACHE_LOCAL)) return false;
    const nome = chave.slice(PREFIXO_CACHE_LOCAL.length);
    return PREFIXOS_DADOS_NEGOCIO.some((prefixo) => nome.startsWith(prefixo));
  });
}

function chavesGuardadas(win) {
  try {
    const chaves = [];
    for (let i = 0; i < win.localStorage.length; i++) chaves.push(win.localStorage.key(i));
    return chaves;
  } catch {
    return [];
  }
}

function enderecoSemSessaoNova(endereco) {
  const url = new URL(endereco);
  url.searchParams.delete(PARAMETRO_SESSAO_NOVA);
  return url.pathname + url.search + url.hash;
}

/* Resultado: "nenhuma" (endereço sem ?novo), "apagou" (começou do zero) ou  */
/* "perguntar" (há dados: o app mostra a confirmação e nada foi apagado).   */
/* Tira o ?novo do endereço em todos os casos: recarregar a página depois    */
/* não apaga nem pergunta de novo.                                           */
export async function prepararSessaoNova(win = window) {
  const params = new URL(win.location.href).searchParams;
  if (!params.has(PARAMETRO_SESSAO_NOVA)) return "nenhuma";
  const demonstracao = params.get(PARAMETRO_SESSAO_NOVA) === VALOR_DEMONSTRACAO;
  win.history.replaceState(null, "", enderecoSemSessaoNova(win.location.href));
  if (!demonstracao && temDadosDoNegocio(chavesGuardadas(win))) return "perguntar";
  await apagarTodosOsDados();
  return "apagou";
}
