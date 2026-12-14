/* Aba Negócio: custos fixos, equipe, impostos, formas de pagamento,
   insumos compartilhados e cópia de segurança. */

import {
  AlertTriangle,
  Building2,
  ChevronDown,
  Clock3,
  CreditCard,
  HelpCircle,
  Info,
  Landmark,
  PiggyBank,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";
import { uid } from "../../armazenamento.js";
import {
  calcularTaxaRecebimento,
  computeNegocioDerivado,
  fmtBRL,
  fmtHoras,
  fmtPct,
  N,
  TEMPO_NAO_PRODUTIVO_MAX_PCT,
  tetoMei,
} from "../../calculos.js";
import { Selo, useToast } from "../../componentes/base.jsx";
import { Ajuda, CAMPO, Campo, CampoMoeda, CampoNumero, CampoPct, SecaoColapsavel } from "../../componentes/campos.jsx";
import { IndicadorAutoSalvar, useAutoSalvar, useAvisoNaoSalvo } from "../../componentes/salvamento.jsx";
import { REFERENCIA_SALARIAL } from "../../dados/referencias.js";
import { MODELOS_OPERACAO, SEGMENTOS, termoEstabelecimento } from "../../dados/segmentos.js";
import { useModoApp } from "../../modoApp.js";
import { GRADIENTE, useT } from "../../tema.js";
import { CopiaSeguranca } from "./CopiaSeguranca.jsx";
import { DiagnosticoSimples } from "./DiagnosticoSimples.jsx";
import { FormasPagamento } from "./FormasPagamento.jsx";
import { ItemInsumoCompartilhado } from "./InsumosCompartilhados.jsx";
import { OnboardingPerfil } from "./Onboarding.jsx";
import { LinhaProfissional } from "./Profissionais.jsx";

export function Negocio({ negocio, onSalvar, servicos, onCarregarExemplo }) {
  const t = useT();
  // Bloco 23: no modo simples, as seções opcionais (insumos compartilhados,
  // referência sindical e ponto de equilíbrio econômico) ficam escondidas.
  // O que já estiver preenchido nelas continua valendo nas contas.
  const { simples } = useModoApp();
  const [n, setN] = useState(negocio);
  const { show, node: toastNode } = useToast();
  const nd = useMemo(() => computeNegocioDerivado(n), [n]);
  const [confirmandoExemplo, setConfirmandoExemplo] = useState(false);
  // Baseado no que está SALVO (prop), não no rascunho ao vivo — senão o aviso de "não
  // configurado" sumiria assim que a pessoa digitasse qualquer coisa, antes de auto-salvar.
  const configuradoSalvo = useMemo(() => computeNegocioDerivado(negocio).configurado, [negocio]);

  const salvarComToast = (novo) => {
    const configuradoAntes = computeNegocioDerivado(negocio).configurado;
    onSalvar(novo);
    const configuradoDepois = computeNegocioDerivado(novo).configurado;
    if (!configuradoAntes && configuradoDepois) show("Tudo pronto! Indo pra Calculadora...");
  };
  const statusSalvar = useAutoSalvar(n, negocio, salvarComToast);
  useAvisoNaoSalvo(statusSalvar !== "salvo");
  const [perfilAberto, setPerfilAberto] = useState(!configuradoSalvo);

  const temDadoRealPreenchido =
    n.custosFixos.some((c) => N(c.valor) > 0) || N(n.proLabore) > 0 || n.regime !== "indefinido" || (servicos || []).length > 0;

  const clicouCarregarExemplo = () => {
    if (temDadoRealPreenchido) setConfirmandoExemplo(true);
    else onCarregarExemplo();
  };

  const addCusto = () => setN({ ...n, custosFixos: [...n.custosFixos, { id: uid(), nome: "", valor: "", semCaixa: false }] });
  const removeCusto = (id) => setN({ ...n, custosFixos: n.custosFixos.filter((i) => i.id !== id) });
  const updateCusto = (id, field, value) =>
    setN({ ...n, custosFixos: n.custosFixos.map((i) => (i.id === id ? { ...i, [field]: value } : i)) });

  const addProfissional = () => setN({ ...n, profissionais: [...(n.profissionais || []), { id: uid(), nome: "", ativo: true }] });
  const removeProfissional = (id) => setN({ ...n, profissionais: (n.profissionais || []).filter((p) => p.id !== id) });
  const updateProfissional = (id, field, value) =>
    setN({ ...n, profissionais: (n.profissionais || []).map((p) => (p.id === id ? { ...p, [field]: value } : p)) });

  const updateRecebimento = (forma, campo, valor) =>
    setN({ ...n, recebimento: { ...(n.recebimento || {}), [forma]: { ...(n.recebimento?.[forma] || {}), [campo]: valor } } });
  const recebimentoCalc = useMemo(() => calcularTaxaRecebimento(n.recebimento), [n.recebimento]);

  const cardStyle = { background: t.surface, border: `1px solid ${t.border}`, boxShadow: t.shadow };

  // Onboarding aparece só até existir um segmento salvo — depois disso vira um card
  // recolhido e editável no topo, não um passo obrigatório repetido toda vez.
  if (!negocio.perfil?.segmento) {
    const concluirOnboarding = (perfil) => {
      const atualizado = { ...n, perfil };
      setN(atualizado);
      onSalvar(atualizado); // confirmação explícita — não espera o debounce do auto-save
      show(`Perfeito, ${perfil.nomeResponsavel.split(" ")[0] || ""}! Vamos aos custos fixos.`);
    };
    return (
      <div className="max-w-lg mx-auto">
        {toastNode}
        <OnboardingPerfil onConcluir={concluirOnboarding} onPularParaExemplo={onCarregarExemplo} />
        <CopiaSeguranca soRestaurar />
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-[1.15fr,1fr] gap-5">
      {!configuradoSalvo && (
        <div
          className="lg:col-span-2 rounded-2xl p-4 min-w-0"
          style={{ background: t.primarySoft, border: `1px dashed ${t.primaryText}55` }}
        >
          {!confirmandoExemplo ? (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex-1 basis-full sm:basis-auto min-w-0">
                <p className="text-sm font-semibold inline-flex items-center gap-1.5" style={{ color: t.text }}>
                  <Sparkles size={14} style={{ color: t.primaryText }} /> Quer ver o app funcionando antes de configurar o seu?
                </p>
                <p className="text-[11px] mt-1" style={{ color: t.textMuted }}>
                  Preenche negócio e 3 serviços de exemplo (números ilustrativos, editáveis) — deixa o Painel e o DRE prontos pra explorar.
                </p>
              </div>
              <button
                type="button"
                onClick={clicouCarregarExemplo}
                className="btn-press touch-target rounded-xl px-3 py-2 text-xs font-semibold w-full sm:w-auto"
                style={{ background: t.primaryText, color: t.onPrimary }}
              >
                Carregar exemplo
              </button>
            </div>
          ) : (
            <div className="pop-in flex items-center gap-2 flex-wrap text-sm" style={{ color: t.danger }}>
              <AlertTriangle size={16} className="shrink-0" />
              <span className="flex-1 basis-full sm:basis-auto min-w-0">
                Isso substitui custos, configurações e serviços que você já preencheu. Seu perfil (nome, segmento e cidade) é mantido. Tem
                certeza?
              </span>
              <button
                type="button"
                onClick={() => {
                  onCarregarExemplo();
                  setConfirmandoExemplo(false);
                }}
                className="btn-press font-semibold underline shrink-0"
              >
                Sim, carregar exemplo
              </button>
              <button
                type="button"
                onClick={() => setConfirmandoExemplo(false)}
                className="btn-press underline shrink-0"
                style={{ color: t.textMuted }}
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      )}

      {/* Já configurado: o banner grande some (era só pra quem tá começando), mas       */}
      {/* deixa um jeito discreto de recarregar o exemplo mesmo assim — a mesma            */}
      {/* confirmação continua valendo, só não fica ocupando espaço em quem já usa o app. */}
      {configuradoSalvo && (
        <div className="lg:col-span-2 min-w-0">
          {!confirmandoExemplo ? (
            <button
              type="button"
              onClick={clicouCarregarExemplo}
              className="btn-press touch-target text-[11px] font-medium inline-flex items-start gap-1 text-left"
              style={{ color: t.textMuted }}
            >
              <Sparkles size={11} className="shrink-0 mt-[2px]" /> recarregar dados de exemplo (substitui o que está preenchido)
            </button>
          ) : (
            <div
              className="pop-in flex items-center gap-2 flex-wrap text-xs rounded-xl p-2.5"
              style={{ background: t.dangerSoft, color: t.danger }}
            >
              <AlertTriangle size={14} className="shrink-0" />
              <span className="flex-1 basis-full sm:basis-auto min-w-0">
                Isso substitui custos, configurações e serviços que você já preencheu. Seu perfil (nome, segmento e cidade) é mantido. Tem
                certeza?
              </span>
              <button
                type="button"
                onClick={() => {
                  onCarregarExemplo();
                  setConfirmandoExemplo(false);
                }}
                className="btn-press font-semibold underline shrink-0"
              >
                Sim, carregar exemplo
              </button>
              <button
                type="button"
                onClick={() => setConfirmandoExemplo(false)}
                className="btn-press underline shrink-0"
                style={{ color: t.textMuted }}
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      )}

      <div className="lg:col-span-2 rounded-2xl p-4 min-w-0" style={cardStyle}>
        <button
          type="button"
          onClick={() => setPerfilAberto((v) => !v)}
          className="btn-press touch-target flex items-center justify-between w-full"
          aria-expanded={perfilAberto}
        >
          <span className="flex items-center gap-2 min-w-0">
            {(() => {
              const Icon = SEGMENTOS.find((s) => s.id === n.perfil?.segmento)?.icon || Building2;
              return <Icon size={16} style={{ color: t.primaryText, flexShrink: 0 }} />;
            })()}
            <span className="text-sm font-semibold truncate min-w-0" style={{ color: t.text }}>
              Perfil do negócio
            </span>
          </span>
          <ChevronDown
            size={15}
            style={{
              color: t.textMuted,
              flexShrink: 0,
              transform: perfilAberto ? "rotate(180deg)" : "none",
              transition: "transform .2s ease",
            }}
          />
        </button>
        {perfilAberto && (
          <div className="pop-in mt-3">
            <div className="grid sm:grid-cols-2 gap-2">
              <Campo label="Nome do responsável">
                <input
                  className={CAMPO}
                  style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, color: t.text }}
                  value={n.perfil?.nomeResponsavel || ""}
                  onChange={(e) => setN({ ...n, perfil: { ...n.perfil, nomeResponsavel: e.target.value } })}
                />
              </Campo>
              <Campo label="Nome fantasia">
                <input
                  className={CAMPO}
                  style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, color: t.text }}
                  value={n.perfil?.nomeFantasia || ""}
                  onChange={(e) => setN({ ...n, perfil: { ...n.perfil, nomeFantasia: e.target.value } })}
                />
              </Campo>
              <Campo label="Segmento">
                <select
                  className={CAMPO}
                  style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, color: t.text }}
                  value={n.perfil?.segmento || ""}
                  onChange={(e) => setN({ ...n, perfil: { ...n.perfil, segmento: e.target.value } })}
                >
                  {SEGMENTOS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Modelo de operação">
                <select
                  className={CAMPO}
                  style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, color: t.text }}
                  value={n.perfil?.modeloOperacao || ""}
                  onChange={(e) => setN({ ...n, perfil: { ...n.perfil, modeloOperacao: e.target.value } })}
                >
                  {MODELOS_OPERACAO.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo label="Cidade">
                <input
                  className={CAMPO}
                  style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, color: t.text }}
                  value={n.perfil?.cidade || ""}
                  onChange={(e) => setN({ ...n, perfil: { ...n.perfil, cidade: e.target.value } })}
                />
              </Campo>
              <Campo label="Estado">
                <input
                  className={CAMPO}
                  style={{ background: t.surfaceAlt, border: `1px solid ${t.border}`, color: t.text }}
                  value={n.perfil?.estado || ""}
                  onChange={(e) => setN({ ...n, perfil: { ...n.perfil, estado: e.target.value.toUpperCase().slice(0, 2) } })}
                />
              </Campo>
            </div>
            <p className="text-[10px] mt-2" style={{ color: t.textMuted }}>
              Mudar o segmento aqui não altera serviços já salvos — só passa a sugerir templates e insumos diferentes pros próximos.
            </p>
          </div>
        )}
      </div>

      {/* space-y-3 e sem linhas divisórias: cada seção já é um cartão com borda; a linha  */}
      {/* entre eles somava ~50px de vão, contra 12px entre os cartões do Painel.         */}
      <div className="rounded-2xl p-5 space-y-3 min-w-0" style={cardStyle}>
        <SecaoColapsavel
          resumo={`${n.custosFixos.length} conta${n.custosFixos.length === 1 ? "" : "s"} · ${fmtBRL(n.custosFixos.reduce((s, c) => s + N(c.valor), 0))}/mês`}
          abertoInicial={!configuradoSalvo}
          titulo={`Contas Fixas d${termoEstabelecimento(n.perfil?.segmento).artigo} ${termoEstabelecimento(n.perfil?.segmento).termo.charAt(0).toUpperCase()}${termoEstabelecimento(n.perfil?.segmento).termo.slice(1)}`}
          icon={Building2}
          ajuda="Despesas que você paga todo mês, atendendo ou não — aluguel, água, luz, contador. Em contabilidade isso se chama 'custo fixo'."
          faq="custo-fixo-variavel"
        >
          <p className="text-[11px] mb-2" style={{ color: t.textMuted }}>
            Comecei com as categorias mais comuns do setor, valores em branco — apague o que não se aplica a você e some o que estiver
            faltando.
          </p>
          {n.perfil?.modeloOperacao === "locatario" && (
            <div className="flex gap-2 items-start rounded-xl p-3 mb-2 text-xs" style={{ background: t.primarySoft, color: t.text }}>
              <Info size={14} className="mt-0.5 shrink-0" style={{ color: t.primaryText }} />
              <p>
                <strong>Você aluga cadeira ou sala.</strong> Se paga um valor fixo por mês, lance em "Aluguel do espaço": ele é um custo
                fixo seu. Se o dono do salão fica com uma porcentagem de cada serviço, deixe o aluguel em branco e informe essa porcentagem
                na Calculadora, no campo "% que fica com o salão".
              </p>
            </div>
          )}
          <div className="space-y-2">
            {n.custosFixos.map((item) => (
              <div key={item.id} className="flex flex-col gap-1.5 rounded-xl p-2" style={{ background: t.surfaceAlt }}>
                <div className="flex gap-2 items-center">
                  <input
                    className={`${CAMPO} min-w-0`}
                    style={{ background: t.surface, border: `1px solid ${t.border}`, color: t.text }}
                    placeholder="ex: aluguel"
                    value={item.nome}
                    onChange={(e) => updateCusto(item.id, "nome", e.target.value)}
                  />
                  <div style={{ width: 110, flexShrink: 0 }}>
                    <CampoMoeda value={item.valor} onChange={(v) => updateCusto(item.id, "valor", v)} />
                  </div>
                  <button type="button" onClick={() => removeCusto(item.id)} className="btn-press shrink-0" style={{ color: t.danger }}>
                    <Trash2 size={16} />
                  </button>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] pl-1" style={{ color: t.textMuted }}>
                  <input type="checkbox" checked={!!item.semCaixa} onChange={(e) => updateCusto(item.id, "semCaixa", e.target.checked)} />
                  não representa saída de caixa (ex: depreciação de equipamento)
                </label>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addCusto}
            className="btn-press mt-2 inline-flex items-center gap-1 text-xs font-medium rounded-lg px-2.5 py-1.5"
            style={{ color: t.primaryText, background: t.primarySoft }}
          >
            <Plus size={13} /> adicionar item
          </button>
        </SecaoColapsavel>

        <SecaoColapsavel
          resumo={`${(n.profissionais || []).filter((p) => p.ativo !== false).length} ativo(s)${nd.comissaoEquipe ? ` · comissão média ${fmtPct(nd.comissaoEquipe.pct)}` : ""}`}
          titulo="Profissionais"
          icon={Building2}
          faq="comissao-parceiros"
          ajuda={`Cadastre quem atende n${termoEstabelecimento(n.perfil?.segmento).artigo} ${termoEstabelecimento(n.perfil?.segmento).termo}. Serve para dividir o faturamento por pessoa no Fechamento Mensal, calcular a comissão média da equipe e lançar o aluguel de quem aluga cadeira.`}
        >
          <p className="text-[11px] mb-2" style={{ color: t.textMuted }}>
            Opcional. Com duas ou mais pessoas atendendo, a Calculadora pode usar a comissão média da equipe. Desmarcar "ativo" tira a
            pessoa das contas e do Fechamento Mensal sem apagar o histórico de meses anteriores.
          </p>
          <div className="space-y-2">
            {(n.profissionais || []).map((p) => (
              <LinhaProfissional
                key={p.id}
                p={p}
                salaoMei={n.regime === "mei"}
                onChange={(campo, valor) => updateProfissional(p.id, campo, valor)}
                onRemove={() => removeProfissional(p.id)}
              />
            ))}
            {(n.profissionais || []).length === 0 && (
              <p className="text-[11px]" style={{ color: t.textMuted }}>
                Nenhum profissional cadastrado ainda.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={addProfissional}
            className="btn-press mt-2 inline-flex items-center gap-1 text-xs font-medium rounded-lg px-2.5 py-1.5"
            style={{ color: t.primaryText, background: t.primarySoft }}
          >
            <Plus size={13} /> adicionar profissional
          </button>
          {nd.comissaoEquipe && (
            <div className="pop-in rounded-xl p-3 mt-3 text-xs space-y-1" style={{ background: t.primarySoft, color: t.primaryText }}>
              <p className="font-semibold">Comissão média da equipe: {fmtPct(nd.comissaoEquipe.pct)}</p>
              <p style={{ color: t.text }}>
                {nd.comissaoEquipe.ponderada
                  ? `Ponderada pelos atendimentos de ${nd.comissaoEquipe.participantes.length} pessoas. Quem atende mais pesa mais.`
                  : `Média simples de ${nd.comissaoEquipe.participantes.length} pessoas, porque falta o número de atendimentos de alguém. Preencha para a média ficar ponderada.`}
              </p>
            </div>
          )}
          {nd.temParceriaValida && (
            <div className="pop-in rounded-xl p-3 mt-3 text-xs space-y-1" style={{ background: t.successSoft, color: t.successText }}>
              <p className="font-semibold">Parceria (Lei do Salão-Parceiro)</p>
              <p style={{ color: t.text }}>
                A cota-parte dos parceiros com CNPJ e contrato homologado fica fora da receita bruta do salão. Na Calculadora, o imposto e a
                taxa da maquininha entram só sobre a parte do salão. No Regime tributário, informe o faturamento de 12 meses já sem as cotas
                repassadas.
                <Ajuda
                  faq="salao-parceiro"
                  texto="A Lei 13.352/2016 permite que o salão repasse ao profissional-parceiro uma cota-parte que não conta como receita do salão. Toque em Entender melhor para os requisitos."
                />
              </p>
            </div>
          )}
          {nd.receitaAluguelCadeiras > 0 && (
            <div className="pop-in rounded-xl p-3 mt-3 text-xs" style={{ background: t.successSoft, color: t.successText }}>
              <p className="font-semibold">Aluguel de cadeiras: {fmtBRL(nd.receitaAluguelCadeiras)}/mês</p>
              <p style={{ color: t.text }}>
                Entra como receita no DRE e reduz o custo fixo que os seus serviços precisam cobrir, de {fmtBRL(nd.custoFixoTotal)} para{" "}
                {fmtBRL(nd.custoFixoLiquido)}.
              </p>
            </div>
          )}
        </SecaoColapsavel>

        <SecaoColapsavel
          resumo={
            !recebimentoCalc
              ? "não informado"
              : recebimentoCalc.completo
                ? `taxa média ${fmtPct(recebimentoCalc.pct, 2)}`
                : `soma ${fmtPct(recebimentoCalc.soma, 0)} — incompleto`
          }
          titulo="Formas de pagamento"
          icon={CreditCard}
          faq="taxa-media-recebimento"
          ajuda="Quanto das suas vendas entra em dinheiro, Pix, débito e crédito, e quanto a maquininha ou o banco cobra em cada um. Com isso, o app calcula uma taxa média para usar no preço dos serviços."
        >
          <p className="text-[11px] mb-2" style={{ color: t.textMuted }}>
            Opcional. Informe que parte das vendas entra por cada forma de pagamento e a taxa cobrada em cada uma. O app calcula a taxa
            média, pesando cada taxa pela parte das vendas. Uma estimativa já ajuda: dá para ajustar depois com o extrato do mês.
          </p>
          <FormasPagamento recebimento={n.recebimento || {}} onChange={updateRecebimento} />
        </SecaoColapsavel>

        {!simples && (
          <SecaoColapsavel
            resumo={`${(n.insumosCompartilhados || []).length} cadastrado(s)`}
            titulo="Insumos compartilhados entre serviços"
            icon={Sparkles}
          >
            <p className="text-[11px] mb-2" style={{ color: t.textMuted }}>
              Coisas como shampoo, touca ou luva costumam ser usadas em vários serviços. Cadastre aqui uma vez só — depois, em cada serviço
              na Calculadora, você escolhe "Compartilhado" e diz o quanto aquele serviço específico usa.
            </p>
            <div className="space-y-2">
              {(n.insumosCompartilhados || []).map((item) => (
                <ItemInsumoCompartilhado
                  key={item.id}
                  item={item}
                  onChange={(novo) =>
                    setN({ ...n, insumosCompartilhados: n.insumosCompartilhados.map((i) => (i.id === novo.id ? novo : i)) })
                  }
                  onRemove={() => setN({ ...n, insumosCompartilhados: n.insumosCompartilhados.filter((i) => i.id !== item.id) })}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                setN({ ...n, insumosCompartilhados: [...(n.insumosCompartilhados || []), { id: uid(), nome: "", modo: "duracao" }] })
              }
              className="btn-press mt-2 inline-flex items-center gap-1 text-xs font-medium rounded-lg px-2.5 py-1.5"
              style={{ color: t.primaryText, background: t.primarySoft }}
            >
              <Plus size={13} /> adicionar insumo compartilhado
            </button>
            {(n.insumosCompartilhados || []).length === 0 && (
              <p className="text-[11px] mt-2" style={{ color: t.textMuted }}>
                Nenhum ainda — opcional. Sem isso, cada serviço continua com seus próprios custos, sem compartilhar nada.
              </p>
            )}
          </SecaoColapsavel>
        )}

        <SecaoColapsavel
          resumo={nd.tempoNaoProdutivoPct > 0 ? `${fmtHoras(nd.horasPraticas)}/mês práticas` : `${nd.horasTotais || 0}h/mês`}
          abertoInicial={!configuradoSalvo}
          titulo="Capacidade produtiva"
          icon={Clock3}
        >
          {/* Em 375 px, três colunas sobrepunham "Dias trabalhados/mês" e "Horas por profissional/dia". */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Campo label="Número de profissionais" hint="incluindo você, sem contar quem aluga cadeira — MEI sozinho(a) = 1">
              <CampoNumero value={n.numeroProfissionais} onChange={(v) => setN({ ...n, numeroProfissionais: v })} />
            </Campo>
            <Campo label="Dias trabalhados/mês">
              <CampoNumero value={n.diasMes} max="31" onChange={(v) => setN({ ...n, diasMes: v })} />
            </Campo>
            <Campo label="Horas por profissional/dia">
              <CampoNumero value={n.horasDia} max="24" onChange={(v) => setN({ ...n, horasDia: v })} />
            </Campo>
          </div>
          <p className="text-xs mt-2" style={{ color: t.textMuted }}>
            Capacidade total: <span className="font-num font-medium">{nd.horasTotais || 0} horas/mês</span> ({nd.numeroProfissionais}{" "}
            {nd.numeroProfissionais > 1 ? "profissionais" : "profissional"} × {n.horasDia || 0}h × {n.diasMes || 0} dias)
          </p>
          {/* Issue #81: capacidade prática, a base do custo fixo por hora. */}
          <div className="mt-3 sm:max-w-xs">
            <CampoPct
              label="Tempo em que não dá para atender"
              value={n.tempoNaoProdutivoPct ?? ""}
              onChange={(v) => setN({ ...n, tempoNaoProdutivoPct: v })}
              ajuda="Parte das horas de trabalho em que ninguém pode ser atendido: intervalos, limpeza e arrumação, atrasos e faltas. Em branco, o app usa 0%. Vale ir ajustando com a sua rotina."
              faq="horas-paradas"
            />
          </div>
          {nd.tempoNaoProdutivoPct > 0 && (
            <p className="text-xs mt-2" style={{ color: t.textMuted }}>
              Capacidade prática: <span className="font-num font-medium">{fmtHoras(nd.horasPraticas)}/mês</span> (sem os{" "}
              {fmtPct(nd.tempoNaoProdutivoPct, Number.isInteger(nd.tempoNaoProdutivoPct) ? 0 : 1)} em que não dá para atender). O custo fixo
              por hora é calculado sobre ela.
            </p>
          )}
          {N(n.tempoNaoProdutivoPct) > TEMPO_NAO_PRODUTIVO_MAX_PCT && (
            <div className="flex gap-2 items-start rounded-xl p-3 mt-2 text-sm" style={{ background: t.warningSoft, color: t.warningText }}>
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>O app considera no máximo {TEMPO_NAO_PRODUTIVO_MAX_PCT}% de tempo em que não dá para atender. Revise esse número.</span>
            </div>
          )}
          {(N(n.diasMes) > 31 || N(n.horasDia) > 24) && (
            <div className="flex gap-2 items-start rounded-xl p-3 mt-2 text-sm" style={{ background: t.warningSoft, color: t.warningText }}>
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>
                {N(n.diasMes) > 31 ? "Um mês tem no máximo 31 dias. " : ""}
                {N(n.horasDia) > 24 ? "Um dia tem no máximo 24 horas. " : ""}
                Revise esses números — capacidade inflada faz o custo por hora, e o preço final, ficarem subestimados.
              </span>
            </div>
          )}
          {nd.numeroProfissionais === 1 && (
            <p className="text-[11px] mt-1.5" style={{ color: t.primaryText }}>
              Trabalhando sozinho(a), o campo "comissão" na Calculadora provavelmente não se aplica — o que sobra é seu pró-labore, não uma
              comissão para terceiros.
            </p>
          )}
        </SecaoColapsavel>

        <SecaoColapsavel
          resumo={N(n.proLabore) > 0 ? `${fmtBRL(N(n.proLabore))}/mês` : "não definido"}
          abertoInicial={!configuradoSalvo}
          titulo="Pró-labore do dono"
          icon={PiggyBank}
          ajuda="É o seu próprio salário. Mesmo trabalhando pra si, seu tempo tem custo — se não colocar isso aqui, o app vai achar que seu trabalho é de graça."
          faq="o-que-e-pro-labore"
        >
          <Campo
            label="Quanto você retira do negócio por mês (ou pagaria a si mesmo por essa função)"
            hint="Erro clássico de MEI/microempresa: não contar o próprio trabalho como custo."
          >
            <CampoMoeda value={n.proLabore} onChange={(v) => setN({ ...n, proLabore: v })} />
          </Campo>
          {N(n.proLabore) <= 0 && (
            <div
              className="pop-in flex gap-2 items-start rounded-xl p-2.5 mt-2 text-xs"
              style={{ background: t.dangerSoft, color: t.danger }}
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              Sem pró-labore definido, seu trabalho está sendo tratado como grátis nos cálculos.
            </div>
          )}
        </SecaoColapsavel>

        {!simples && (
          <SecaoColapsavel resumo="consulta" titulo="Referência salarial sindical (consulta)" icon={Landmark}>
            <div className="flex gap-2 items-start rounded-xl p-3 text-xs mb-3" style={{ background: t.warningSoft, color: t.warningText }}>
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                Essa convenção vale para o Estado da Bahia, <b>exceto Salvador e municípios com sindicato patronal próprio</b> — o que
                provavelmente inclui Feira de Santana (que tem o SINDBEFS). Use como referência de contexto, não como número automático —
                nada aqui entra em nenhum cálculo sozinho.
              </span>
            </div>
            <div className="space-y-1">
              {REFERENCIA_SALARIAL.pisos.map((p) => (
                <div
                  key={p.funcao}
                  className="flex items-center justify-between text-xs py-1"
                  style={{ borderBottom: `1px solid ${t.border}` }}
                >
                  <span style={{ color: t.textMuted }}>{p.funcao}</span>
                  <span className="font-num font-medium" style={{ color: t.text }}>
                    {fmtBRL(p.valor)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs py-2 mt-1" style={{ color: t.textMuted }}>
              <span>{REFERENCIA_SALARIAL.beneficio.nome}</span>
              <span className="font-num font-medium shrink-0 ml-2" style={{ color: t.text }}>
                {fmtBRL(REFERENCIA_SALARIAL.beneficio.valor)}/mês
              </span>
            </div>
            <div className="text-[11px] mt-1">
              <Selo tipo="legal">
                {REFERENCIA_SALARIAL.fonte} — {REFERENCIA_SALARIAL.documento}
              </Selo>
            </div>
          </SecaoColapsavel>
        )}

        <SecaoColapsavel
          resumo={n.regime === "indefinido" ? "não definido" : n.regime === "mei" ? "MEI" : `Simples · ${fmtPct(nd.impostoPct, 1)}`}
          abertoInicial={!configuradoSalvo}
          titulo="Regime tributário"
          icon={Landmark}
        >
          <div className="flex gap-1.5 mb-3">
            {[
              { id: "indefinido", label: "Ainda não sei" },
              { id: "mei", label: "MEI" },
              { id: "simples", label: "Simples Nacional" },
            ].map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => setN({ ...n, regime: r.id })}
                className="btn-press rounded-lg px-3 py-1.5 text-xs font-medium"
                style={{
                  background: n.regime === r.id ? t.primaryText : t.surfaceAlt,
                  color: n.regime === r.id ? t.onPrimary : t.textMuted,
                  border: `1px solid ${n.regime === r.id ? t.primaryText : t.border}`,
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          {n.regime === "indefinido" && (
            <div className="flex gap-2 items-start rounded-xl p-3 text-sm" style={{ background: t.surfaceAlt, color: t.textMuted }}>
              <Info size={15} className="mt-0.5 shrink-0" />
              Sem regime definido, nenhum imposto entra no preço calculado — o preço final ficará subestimado. Defina assim que souber.
            </div>
          )}

          {n.regime === "mei" && (
            <Campo
              label="Valor do seu DAS-MEI atual (do boleto mensal)"
              hint="O DAS-MEI é um valor fixo, não um % do faturamento — por isso ele entra como custo fixo, não como imposto sobre o preço."
            >
              <CampoMoeda value={n.meiDas} onChange={(v) => setN({ ...n, meiDas: v })} />
            </Campo>
          )}
          {/* Issue #103: teto do MEI do ano, com a mudança da LC 238/2026. */}
          {n.regime === "mei" && <InfoTetoMei ano={new Date().getFullYear()} />}

          {n.regime === "simples" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Campo
                  label="Receita bruta últimos 12 meses (RBT12)"
                  faq="rbt12-aliquota-efetiva"
                  ajuda="Tudo o que o negócio faturou nos últimos 12 meses, somado. O Simples Nacional usa esse total pra achar sua alíquota: quanto maior o faturamento acumulado, maior o percentual de imposto. Seu contador tem esse número."
                >
                  <CampoMoeda value={n.rbt12} onChange={(v) => setN({ ...n, rbt12: v })} />
                </Campo>
                <Campo
                  label="Folha de pagamento 12 meses"
                  hint="salários + pró-labore + encargos + FGTS"
                  faq="fator-r"
                  ajuda="Quanto o negócio gastou com pessoas em 12 meses, incluindo o seu pró-labore. Dividido pelo faturamento, isso dá o Fator R: a partir de 28%, o imposto pode cair do Anexo V para o Anexo III, que é mais barato."
                >
                  <CampoMoeda value={n.folha12} onChange={(v) => setN({ ...n, folha12: v })} />
                </Campo>
              </div>
              {nd.temParceriaValida && (
                <p className="text-[11px] flex items-start gap-1" style={{ color: t.primaryText }}>
                  <Info size={12} className="mt-0.5 shrink-0" />
                  <span>
                    Com parceiros: a receita de 12 meses é a do salão, já sem as cotas-parte repassadas, e a folha não inclui os parceiros
                    (eles não são empregados).
                  </span>
                </p>
              )}
              <label className="flex items-start gap-2 text-xs rounded-xl p-2.5" style={{ background: t.surfaceAlt, color: t.textMuted }}>
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={n.atividadeSempreAnexoIII}
                  onChange={(e) => setN({ ...n, atividadeSempreAnexoIII: e.target.checked })}
                />
                <span>
                  Minha atividade principal é cabeleireiro, barbeiro, manicure, pedicure, esteticista ou depilador — pela Solução de
                  Consulta Cosit nº 127/2021, a Receita Federal entende que esses serviços vão para o Anexo III independentemente do Fator
                  R. Desmarque se quiser que eu aplique o Fator R normalmente. Confirme com seu contador antes de decidir.
                </span>
              </label>

              <DiagnosticoSimples n={n} nd={nd} />

              {nd.aliqInfo && N(n.rbt12) > 0 && (
                <div className="rounded-xl p-3" style={{ background: t.surfaceAlt }}>
                  <p className="text-[11px] font-medium mb-1" style={{ color: t.textMuted }}>
                    Detalhes do cálculo
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: t.textMuted }}>
                    <span>
                      Fator R: <b className="font-num">{fmtPct((nd.fatorR || 0) * 100)}</b>
                      <Ajuda
                        faq="fator-r"
                        texto="Folha de pagamento ÷ faturamento dos últimos 12 meses. A partir de 28%, serviços que estariam no Anexo V passam para o Anexo III, com imposto menor."
                      />
                    </span>
                    <span>
                      Anexo aplicado: <b>{nd.anexoUsado}</b>
                    </span>
                    <span>
                      Alíquota nominal: <b className="font-num">{fmtPct(nd.aliqInfo.aliqNominal * 100)}</b>
                      <Ajuda
                        faq="rbt12-aliquota-efetiva"
                        texto="O percentual de tabela da sua faixa de faturamento. Não é o que você paga de fato: a lei desconta uma parcela fixa, e o resultado é a alíquota efetiva ao lado."
                      />
                    </span>
                    <span>
                      Alíquota efetiva: <b className="font-num">{fmtPct(nd.impostoPct, 2)}</b>
                      <Ajuda
                        faq="rbt12-aliquota-efetiva"
                        texto="O percentual de imposto que você realmente paga sobre cada venda. É este número que o app embute no preço dos seus serviços."
                      />
                    </span>
                  </div>
                </div>
              )}
              <div className="text-[11px]">
                <Selo tipo="legal">tabela Simples Nacional 2026, Anexos III e V — LC 123/2006</Selo>
              </div>
            </div>
          )}
        </SecaoColapsavel>

        {!simples && (
          <SecaoColapsavel
            resumo={N(n.capitalInvestido) > 0 ? `${fmtBRL(N(n.capitalInvestido))} investido` : "não definido"}
            titulo="Para o ponto de equilíbrio econômico"
            icon={TrendingUp}
            faq="ponto-de-equilibrio"
            ajuda="Opcional. Serve pra responder: o negócio rende mais do que se esse dinheiro estivesse aplicado no banco? Se rende menos, você está trabalhando sem o retorno que o risco do negócio exige."
          >
            <div className="grid grid-cols-2 gap-2">
              <Campo label="Capital investido no negócio" hint="equipamentos, reforma, capital de giro">
                <CampoMoeda value={n.capitalInvestido} onChange={(v) => setN({ ...n, capitalInvestido: v })} />
              </Campo>
              <Campo label="Taxa de retorno alternativa ao mês" hint="ex: CDI do seu banco">
                <div className="flex items-center gap-1">
                  <input
                    className={`${CAMPO} font-num`}
                    style={{ background: t.surface, border: `1px solid ${t.border}`, color: t.text }}
                    type="number"
                    min="0"
                    step="0.1"
                    value={n.taxaRetorno}
                    onChange={(e) => setN({ ...n, taxaRetorno: e.target.value })}
                  />
                  <span className="text-sm" style={{ color: t.textMuted }}>
                    %
                  </span>
                </div>
              </Campo>
            </div>
          </SecaoColapsavel>
        )}

        <CopiaSeguranca />

        <div className="flex items-center justify-center py-1">
          <IndicadorAutoSalvar status={statusSalvar} />
        </div>
        <p className="text-[11px] text-center" style={{ color: t.textMuted }}>
          🔒 Seus dados ficam salvos neste dispositivo, sozinho — não precisa de botão.
        </p>
      </div>

      <div className="space-y-4 min-w-0">
        <div className="pop-in rounded-2xl p-5" style={{ backgroundImage: GRADIENTE, color: "#fff" }}>
          <span className="text-xs uppercase tracking-wider" style={{ color: "rgba(255,255,255,.85)" }}>
            Resumo do negócio
          </span>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <ResumoItem label="Custo fixo total/mês" valor={fmtBRL(nd.custoFixoTotal)} />
            <ResumoItem label="Custo fixo por hora" valor={fmtBRL(nd.custoFixoPorHora)} />
            <ResumoItem
              label={nd.tempoNaoProdutivoPct > 0 ? "Capacidade prática/mês" : "Capacidade/mês"}
              valor={nd.tempoNaoProdutivoPct > 0 ? fmtHoras(nd.horasPraticas) : `${nd.horasTotais || 0} h`}
            />
            <ResumoItem label="Imposto sobre preço" valor={fmtPct(nd.impostoPct, 2)} />
            {nd.receitaAluguelCadeiras > 0 && (
              <ResumoItem label="Aluguel de cadeiras recebido" valor={`− ${fmtBRL(nd.receitaAluguelCadeiras)}`} />
            )}
            {nd.comissaoEquipe && <ResumoItem label="Comissão média da equipe" valor={fmtPct(nd.comissaoEquipe.pct)} />}
            {nd.taxaRecebimento && <ResumoItem label="Taxa média de recebimento" valor={fmtPct(nd.taxaRecebimento.pct, 2)} />}
          </div>
          {nd.receitaAluguelCadeiras > 0 && (
            <p className="text-[11px] mt-3" style={{ color: "rgba(255,255,255,.85)" }}>
              O custo fixo por hora já desconta o aluguel recebido: {fmtBRL(nd.custoFixoLiquido)} ÷ {fmtHoras(nd.horasPraticas)}.
            </p>
          )}
        </div>
        <div className="rounded-2xl p-4 flex gap-2 items-start" style={{ background: t.surfaceAlt, border: `1px dashed ${t.border}` }}>
          <HelpCircle size={16} className="mt-0.5 shrink-0" style={{ color: t.textMuted }} />
          <p className="text-xs" style={{ color: t.textMuted }}>
            Essas configurações valem para o negócio inteiro. Cada serviço que você calcular na aba Calculadora usa esse custo fixo por hora
            e essa alíquota de imposto automaticamente.
          </p>
        </div>
      </div>
      {toastNode}
    </div>
  );
}

function ResumoItem({ label, valor }) {
  return (
    <div>
      <p className="text-[11px]" style={{ color: "rgba(255,255,255,.75)" }}>
        {label}
      </p>
      <p className="font-num font-semibold text-sm mt-0.5">{valor}</p>
    </div>
  );
}

/* Issue #103: teto do MEI do ano e do próximo, quando muda (LC 238/2026). O aviso com o */
/* faturamento planejado fica no Painel, que conhece os serviços.                        */
function InfoTetoMei({ ano }) {
  const t = useT();
  const teto = tetoMei(ano);
  const proximo = tetoMei(ano + 1);
  return (
    <div className="flex gap-2 items-start rounded-xl p-3 mt-3 text-xs" style={{ background: t.surfaceAlt, color: t.textMuted }}>
      <Info size={14} className="mt-0.5 shrink-0" />
      <span>
        Teto do MEI em {ano}: <span className="font-num font-medium">{fmtBRL(teto)}</span> por ano, média de{" "}
        <span className="font-num">{fmtBRL(teto / 12)}</span> por mês.
        {proximo !== teto && (
          <>
            {" "}
            Em {ano + 1}, <span className="font-num font-medium">{fmtBRL(proximo)}</span> (Lei Complementar nº 238/2026).
          </>
        )}{" "}
        Quem abre o MEI no meio do ano tem teto proporcional aos meses de atividade. O Painel avisa quando o faturamento planejado chegar
        perto.
        <Ajuda faq="teto-mei" texto="Serviços, venda de produtos e aluguel de cadeira contam para o teto." />
      </span>
    </div>
  );
}
