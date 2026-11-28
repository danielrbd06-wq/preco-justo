/* Segmentos, formas de trabalho e o que cada segmento traz pronto
   (serviços e insumos sugeridos). */
import { Brush, Building2, Eye, Flower2, Hand, Scissors, Sparkles, Waves } from "lucide-react";
import { uid } from "../armazenamento.js";

// Taxonomia do onboarding — segmento e modelo de operação. Ícones novos (Scissors/Hand/
// Flower2) justificados pela clareza visual real que um seletor de segmento precisa.
// Bloco 22: tranças, sobrancelhas e cílios e maquiagem ganharam segmento próprio; os ids
// antigos não mudam (só o rótulo de manicure e de estética ficou mais amplo), então quem
// já escolheu um segmento continua com ele.
export const SEGMENTOS = [
  { id: "barbearia", label: "Barbearia", icon: Scissors },
  { id: "salao", label: "Salão de Cabeleireiro", icon: Sparkles },
  { id: "trancas", label: "Tranças e Penteados", icon: Waves },
  { id: "manicure", label: "Manicure, Pedicure e Nail Designer", icon: Hand },
  { id: "sobrancelhas", label: "Sobrancelhas e Cílios", icon: Eye },
  { id: "maquiagem", label: "Maquiagem", icon: Brush },
  { id: "estetica", label: "Estética e Depilação", icon: Flower2 },
  { id: "misto", label: "Espaço Misto", icon: Building2 },
];
export const MODELOS_OPERACAO = [
  { id: "autonomo", label: "Autônomo(a), sozinho(a)", descricao: "Só eu atendo, sem equipe." },
  {
    id: "equipe",
    label: "Equipe / cadeiras comissionadas ou alugadas",
    descricao: "Tenho profissionais comissionados ou que alugam espaço.",
  },
  { id: "clt", label: "Empresa com funcionários CLT", descricao: "Tenho funcionário(s) registrado(s) em carteira." },
  {
    id: "locatario",
    label: "Alugo cadeira ou sala em outro salão",
    descricao: "Pago ao dono do espaço e fico com o valor dos meus serviços.",
  },
];

// Termo neutro de "o seu negócio" por segmento — evita a palavra "salão" fixa quando o
// usuário é barbearia, manicure etc. "barbearia" é feminino, os demais são masculinos —
// por isso guarda o artigo junto, pra concordância (do/da, no/na) sair certa.
const TERMO_ESTABELECIMENTO_POR_SEGMENTO = {
  barbearia: { termo: "barbearia", artigo: "a" },
  salao: { termo: "salão", artigo: "o" },
  trancas: { termo: "espaço", artigo: "o" },
  manicure: { termo: "studio", artigo: "o" },
  sobrancelhas: { termo: "studio", artigo: "o" },
  maquiagem: { termo: "studio", artigo: "o" },
  estetica: { termo: "studio", artigo: "o" },
  misto: { termo: "negócio", artigo: "o" },
};
export function termoEstabelecimento(segmento) {
  return TERMO_ESTABELECIMENTO_POR_SEGMENTO[segmento] || TERMO_ESTABELECIMENTO_POR_SEGMENTO.misto;
}

/* Preenchimento rápido: SÓ nome e categoria, nenhum valor numérico —      */
/* preço, custo e tempo continuam 100% do que a pessoa informar, sempre.  */
// Templates de preenchimento rápido na Calculadora — só nome + categoria, nenhum valor
// pré-preenchido. Varia por segmento (ver Especificacao_Onboarding.md, §2).
export const TEMPLATES_SERVICO_POR_SEGMENTO = {
  barbearia: [
    { nome: "Corte Masculino", categoria: "Cabelo" },
    { nome: "Barba", categoria: "Barba" },
    { nome: "Corte + Barba", categoria: "Combo" },
    { nome: "Sobrancelha", categoria: "Barba" },
    { nome: "Pigmentação de Barba", categoria: "Barba" },
  ],
  salao: [
    { nome: "Corte e Escova", categoria: "Cabelo" },
    { nome: "Escova", categoria: "Cabelo" },
    { nome: "Coloração", categoria: "Cabelo" },
    { nome: "Mechas", categoria: "Cabelo" },
    { nome: "Hidratação", categoria: "Cabelo" },
    { nome: "Progressiva", categoria: "Cabelo" },
    { nome: "Alongamento Capilar", categoria: "Cabelo" },
    { nome: "Tratamento para Cachos", categoria: "Cabelo" },
  ],
  trancas: [
    { nome: "Box Braids", categoria: "Tranças" },
    { nome: "Tranças Nagô", categoria: "Tranças" },
    { nome: "Twist", categoria: "Tranças" },
    { nome: "Manutenção de Tranças", categoria: "Tranças" },
    { nome: "Penteado", categoria: "Penteado" },
  ],
  manicure: [
    { nome: "Manicure", categoria: "Unha" },
    { nome: "Pedicure", categoria: "Unha" },
    { nome: "Manicure + Pedicure", categoria: "Combo" },
    { nome: "Esmaltação em Gel", categoria: "Unha" },
    { nome: "Alongamento de Unha", categoria: "Unha" },
    { nome: "Unha de Fibra de Vidro", categoria: "Unha" },
    { nome: "Manutenção de Alongamento", categoria: "Unha" },
    { nome: "Blindagem de Unha", categoria: "Unha" },
    { nome: "Spa dos Pés", categoria: "Pés" },
  ],
  sobrancelhas: [
    { nome: "Design de Sobrancelha", categoria: "Sobrancelha" },
    { nome: "Design com Henna", categoria: "Sobrancelha" },
    { nome: "Brow Lamination", categoria: "Sobrancelha" },
    { nome: "Extensão de Cílios", categoria: "Cílios" },
    { nome: "Manutenção de Cílios", categoria: "Cílios" },
    { nome: "Lash Lifting", categoria: "Cílios" },
  ],
  maquiagem: [
    { nome: "Maquiagem Social", categoria: "Maquiagem" },
    { nome: "Maquiagem de Noiva", categoria: "Maquiagem" },
    { nome: "Maquiagem + Penteado", categoria: "Combo" },
    { nome: "Penteado", categoria: "Penteado" },
    { nome: "Curso de Automaquiagem", categoria: "Curso" },
  ],
  estetica: [
    { nome: "Limpeza de Pele", categoria: "Estética" },
    { nome: "Design de Sobrancelha", categoria: "Estética" },
    { nome: "Depilação com Cera", categoria: "Depilação" },
    { nome: "Depilação com Linha", categoria: "Depilação" },
    { nome: "Massagem Relaxante", categoria: "Estética" },
    { nome: "Drenagem Linfática", categoria: "Estética" },
    { nome: "Micropigmentação", categoria: "Estética" },
  ],
  misto: [
    { nome: "Corte Masculino", categoria: "Cabelo" },
    { nome: "Corte e Escova", categoria: "Cabelo" },
    { nome: "Manicure", categoria: "Unha" },
    { nome: "Design de Sobrancelha", categoria: "Sobrancelha" },
    { nome: "Maquiagem Social", categoria: "Maquiagem" },
    { nome: "Limpeza de Pele", categoria: "Estética" },
    { nome: "Barba", categoria: "Barba" },
  ],
};
export const TEMPLATES_SERVICO = TEMPLATES_SERVICO_POR_SEGMENTO.misto;

// Checklist de insumos sugerido ao criar um serviço novo — mesma lógica: só nomes, sem
// valores. Varia por segmento; o genérico (salão) fica como piso pra quem ainda não
// completou o onboarding ou escolheu "Espaço Misto".
const INSUMOS_SUGERIDOS_POR_SEGMENTO = {
  barbearia: [
    { nome: "Lâmina/gilete", modo: "unidade" },
    { nome: "Espuma ou gel de barbear", modo: "duracao" },
    { nome: "Pomada modeladora", modo: "duracao" },
    { nome: "Toalha descartável", modo: "unidade" },
    { nome: "Álcool antisséptico", modo: "duracao" },
  ],
  salao: [
    { nome: "Produtos químicos (coloração, alisamento etc.)", modo: "duracao" },
    { nome: "Shampoo e condicionador", modo: "duracao" },
    { nome: "Máscara ou hidratação", modo: "duracao" },
    { nome: "Touca descartável", modo: "unidade" },
    { nome: "Luvas", modo: "unidade" },
  ],
  trancas: [
    { nome: "Cabelo sintético (jumbo)", modo: "unidade" },
    { nome: "Gel ou pomada para tranças", modo: "duracao" },
    { nome: "Mousse finalizador", modo: "duracao" },
    { nome: "Elásticos", modo: "unidade" },
  ],
  manicure: [
    { nome: "Esmalte", modo: "duracao" },
    { nome: "Removedor / acetona", modo: "duracao" },
    { nome: "Lixa de unha", modo: "unidade" },
    { nome: "Palito / espátula", modo: "unidade" },
    { nome: "Algodão", modo: "duracao" },
    { nome: "Gel ou fibra de vidro", modo: "duracao" },
  ],
  sobrancelhas: [
    { nome: "Henna", modo: "duracao" },
    { nome: "Fios para extensão de cílios", modo: "duracao" },
    { nome: "Cola para cílios", modo: "duracao" },
    { nome: "Microbrush", modo: "unidade" },
    { nome: "Removedor de cola", modo: "duracao" },
  ],
  maquiagem: [
    { nome: "Base e corretivo", modo: "duracao" },
    { nome: "Pó, blush e iluminador", modo: "duracao" },
    { nome: "Cílios postiços", modo: "unidade" },
    { nome: "Esponja de maquiagem", modo: "duracao" },
    { nome: "Demaquilante", modo: "duracao" },
  ],
  estetica: [
    { nome: "Luvas descartáveis", modo: "unidade" },
    { nome: "Algodão", modo: "duracao" },
    { nome: "Sérum ou ácido facial", modo: "duracao" },
    { nome: "Máscara facial", modo: "unidade" },
    { nome: "Álcool antisséptico", modo: "duracao" },
    { nome: "Cera depilatória", modo: "duracao" },
  ],
};

// Converte a sugestão simples (nome + modo) do segmento na forma completa que um item de
// custo variável precisa, com todo o resto em branco pra pessoa preencher.
export function custosVariaveisIniciaisPorSegmento(segmento) {
  const lista = INSUMOS_SUGERIDOS_POR_SEGMENTO[segmento] || INSUMOS_SUGERIDOS_POR_SEGMENTO.salao;
  return lista.map((item) =>
    item.modo === "unidade"
      ? { id: uid(), nome: item.nome, modo: "unidade", valorCompra: "", quantidadeComprada: "", usoPorAtendimento: "1" }
      : { id: uid(), nome: item.nome, modo: "duracao", valorCompra: "", duracaoValor: "", duracaoUnidade: "dias" },
  );
}
