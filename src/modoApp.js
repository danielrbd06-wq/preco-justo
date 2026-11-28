/* Modo do app (Bloco 23). "Simples" mostra só o essencial: o preço de cada
   serviço e quanto sobra no mês. "Completo" mostra tudo. As contas são as
   mesmas nos dois modos: o simples só esconde abas e seções, nenhum dado é
   apagado nem deixa de entrar no cálculo. */
import { createContext, useContext } from "react";

// Preferência guardada no aparelho, como o tema. Fora do "negocio:config" de
// propósito: a aba Negócio salva sozinha o rascunho dela, e uma troca de modo
// feita pelo menu do topo seria desfeita por esse salvamento.
export const CHAVE_MODO = "preco-justo:modo";

export const MODOS = [
  {
    id: "simples",
    label: "Simples",
    descricao: "Só o essencial: o preço de cada serviço e quanto sobra no mês.",
  },
  {
    id: "completo",
    label: "Completo",
    descricao: "Tudo: DRE, pontos de equilíbrio, impostos em detalhe, estoque e observatório.",
  },
];

const ABAS_DO_SIMPLES = ["negocio", "calculadora", "painel", "faq"];

/* Quem ainda não escolheu (instalou antes do Bloco 23) continua no completo. */
export function lerModo(valor) {
  return valor === "simples" ? "simples" : "completo";
}

export function abaVisivel(aba, simples) {
  return !simples || ABAS_DO_SIMPLES.includes(aba);
}

export const ModoAppCtx = createContext({ simples: false, mudarModo: () => {} });
export const useModoApp = () => useContext(ModoAppCtx);
