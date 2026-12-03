/* Painel (Issue #81): as três bases de capacidade lado a lado. A total mostra o tamanho
   do negócio, a prática é a base do preço e a agenda é o que se espera vender. As horas
   práticas sem atendimento planejado são as horas paradas: o custo delas é a parte das
   contas fixas que nenhum preço cobre, e explica por que o mês sobra menos do que a
   margem de cada serviço promete. */
import { CalendarClock } from "lucide-react";
import { useId } from "react";
import { fmtBRL, fmtHoras, fmtPct } from "../../calculos.js";
import { Ajuda } from "../../componentes/campos.jsx";
import { useT } from "../../tema.js";

export function HorasParadasCard({ hp, dre, custoFixoPorHora }) {
  const t = useT();
  const idTitulo = useId();
  const pratica = hp.horasNaoProdutivas > 0.05;
  // A conta fecha com a DRE quando a agenda cabe na capacidade prática. Issue #109: a
  // margem dos produtos de revenda também entra, porque não ocupa hora de cadeira.
  const margemProdutos = Number(dre.margemContribuicaoProdutos) || 0;
  const fechaComDRE = Math.abs(hp.lucroServicosAntesHorasParadas + margemProdutos - hp.custoHorasParadas - dre.resultadoOperacional) < 0.05;
  const largura = (h) => `${Math.max(0, Math.min(100, (h / hp.horasTotais) * 100))}%`;
  const faixas = [
    { nome: "Agenda planejada", horas: Math.min(hp.horasAgenda, hp.horasPraticas), cor: t.primary },
    { nome: "Horas paradas", horas: hp.horasParadas, cor: t.warning },
    ...(pratica ? [{ nome: "Não dá para atender", horas: hp.horasNaoProdutivas, cor: t.border }] : []),
  ];

  return (
    <section
      aria-labelledby={idTitulo}
      className="pop-in rounded-2xl p-5"
      style={{ background: t.surface, border: `1px solid ${t.border}`, boxShadow: t.shadow }}
    >
      <p id={idTitulo} className="text-sm font-semibold flex items-center gap-1.5" style={{ color: t.text }}>
        <CalendarClock size={15} style={{ color: t.primaryText }} />
        Agenda e horas paradas
        <Ajuda
          faq="horas-paradas"
          texto="Horas paradas são as horas em que daria para atender, mas não há atendimento planejado. As contas fixas dessas horas não entram no preço de nenhum serviço."
        />
      </p>

      <p className="text-sm mt-2" style={{ color: t.text }}>
        A agenda planejada usa <span className="font-num font-semibold">{fmtHoras(hp.horasAgenda)}</span> de{" "}
        <span className="font-num font-semibold">{fmtHoras(hp.horasTotais)}</span> ({fmtPct(hp.ocupacaoTotalPct, 0)} da capacidade total).
        {pratica && (
          <>
            {" "}
            Tirando o tempo em que não dá para atender, sobram <span className="font-num font-semibold">{fmtHoras(hp.horasPraticas)}</span>{" "}
            práticas, e a agenda ocupa {fmtPct(hp.ocupacaoPraticaPct, 0)} delas.
          </>
        )}
      </p>

      <div className="mt-3 h-2.5 rounded-full overflow-hidden flex" style={{ background: t.surfaceAlt }} aria-hidden="true">
        {faixas.map((f) => (
          <div key={f.nome} className="transition-[width] duration-500 ease-out" style={{ width: largura(f.horas), background: f.cor }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {faixas.map((f) => (
          <span key={f.nome} className="flex items-center gap-1.5 text-[11px]" style={{ color: t.textMuted }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: f.cor, border: `1px solid ${t.border}` }} />
            <span>
              {f.nome}: <span className="font-num">{fmtHoras(f.horas)}</span>
            </span>
          </span>
        ))}
      </div>

      {hp.acimaDaCapacidadePratica ? (
        <p className="text-sm mt-3 rounded-xl p-3" style={{ background: t.dangerSoft, color: t.danger }}>
          A agenda planejada passa da capacidade {pratica ? "prática" : "do negócio"} em{" "}
          <span className="font-num font-semibold">{fmtHoras(hp.horasAgenda - hp.horasPraticas)}</span>. Confira os atendimentos por mês dos
          serviços{pratica ? " ou o tempo em que não dá para atender, no Negócio" : " ou a capacidade, no Negócio"}.
        </p>
      ) : hp.horasParadas <= 0.05 ? (
        <p className="text-sm mt-3 rounded-xl p-3" style={{ background: t.successSoft, color: t.successText }}>
          A agenda ocupa toda a capacidade {pratica ? "prática" : "do negócio"}: não há horas paradas.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 mt-4 pt-3" style={{ borderTop: `1px solid ${t.border}` }}>
            <span className="text-sm" style={{ color: t.text }}>
              Custo das horas paradas
            </span>
            <span className="font-num text-lg font-bold whitespace-nowrap" style={{ color: t.text }}>
              {fmtBRL(hp.custoHorasParadas)}/mês
            </span>
          </div>
          <p className="text-[11px] mt-0.5" style={{ color: t.textMuted }}>
            {fmtHoras(hp.horasParadas)} × {fmtBRL(custoFixoPorHora)} de custo fixo por hora
          </p>
          {fechaComDRE && (
            <p className="text-sm mt-3" style={{ color: t.text }}>
              Com as margens que você escolheu, os serviços deixam{" "}
              <span className="font-num font-semibold">{fmtBRL(hp.lucroServicosAntesHorasParadas)}</span>
              {margemProdutos !== 0 && (
                <>
                  {" "}
                  e os produtos, <span className="font-num font-semibold">{fmtBRL(margemProdutos)}</span>,
                </>
              )}{" "}
              no mês. As horas paradas levam <span className="font-num font-semibold">{fmtBRL(hp.custoHorasParadas)}</span>, e sobra{" "}
              <span className="font-num font-semibold">{fmtBRL(dre.resultadoOperacional)}</span>, o resultado da DRE.
            </p>
          )}
          {hp.custoFixoPorHoraAgenda !== null && (
            <p className="text-xs mt-3 rounded-xl p-3" style={{ background: t.warningSoft, color: t.warningText }}>
              Para pagar as contas fixas só com a agenda de hoje, o custo fixo por hora iria de {fmtBRL(custoFixoPorHora)} para{" "}
              {fmtBRL(hp.custoFixoPorHoraAgenda)}, e os preços subiriam junto. Isso tende a afastar clientes e esvaziar mais a agenda: o
              caminho é ocupar as horas paradas, não subir o preço.
            </p>
          )}
        </>
      )}
    </section>
  );
}
