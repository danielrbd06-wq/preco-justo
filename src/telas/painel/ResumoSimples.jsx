/* Painel do modo simples (Bloco 23): o mês em três números — quanto entra,
   quanto sai e quanto sobra — e o faturamento mínimo para não ter prejuízo.
   Usa o mesmo DRE e o mesmo ponto de equilíbrio contábil do modo completo:
   entra − sai = resultado operacional do DRE, sem nenhuma conta nova. */
import { fmtBRL, fmtHoras, fmtPct, N, pontoEquilibrioSemanal } from "../../calculos.js";
import { Selo } from "../../componentes/base.jsx";
import { Ajuda } from "../../componentes/campos.jsx";
import { useT } from "../../tema.js";

export function ResumoSimples({ dre, pontoEquilibrioMes, atendimentosEquilibrio, proLabore, horasParadas = null }) {
  const t = useT();
  const comParceiros = N(dre.cotaParteParceiros) > 0;
  const entra = N(dre.receitaBruta) + N(dre.aluguelRecebido);
  const sai = N(dre.impostos) + N(dre.custosVariaveisTotais) + N(dre.custosFixos);
  const sobra = N(dre.resultadoOperacional);
  const positivo = sobra >= 0;
  const temMinimo = Number.isFinite(pontoEquilibrioMes) && pontoEquilibrioMes > 0;

  const linhas = [
    {
      rotulo: "Entra",
      valor: entra,
      nota: comParceiros
        ? "a parte do salão no que os clientes pagam, sem a cota dos parceiros"
        : `o que os clientes pagam pelos serviços do mês${N(dre.aluguelRecebido) > 0 ? ", mais o aluguel de cadeiras" : ""}`,
    },
    {
      rotulo: "Sai",
      valor: sai,
      nota: `materiais, comissões, taxas, impostos e contas fixas${proLabore > 0 ? `, incluindo o seu pró-labore de ${fmtBRL(proLabore)}` : ""}`,
    },
  ];

  return (
    <div className="rounded-2xl p-5" style={{ background: t.surface, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>
      <div className="flex items-start justify-between gap-2 flex-wrap mb-3">
        <p className="text-sm font-semibold" style={{ color: t.text }}>
          Seu mês em três números
          <Ajuda
            faq="dre"
            texto="Quanto entra com os seus serviços, quanto sai com tudo o que o negócio paga (inclusive você) e o que sobra no fim."
          />
        </p>
        <Selo tipo="calculado">projeção com a configuração de hoje</Selo>
      </div>

      <div className="space-y-2">
        {linhas.map((l) => (
          <div key={l.rotulo} className="flex items-start justify-between gap-3 rounded-xl p-3" style={{ background: t.surfaceAlt }}>
            <div className="min-w-0">
              <p className="text-sm font-semibold" style={{ color: t.text }}>
                {l.rotulo}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: t.textMuted }}>
                {l.nota}
              </p>
            </div>
            <p className="font-num text-base font-semibold shrink-0 whitespace-nowrap" style={{ color: t.text }}>
              {fmtBRL(l.valor)}
            </p>
          </div>
        ))}
        <div
          className="flex items-center justify-between gap-3 rounded-xl p-3"
          style={{ background: positivo ? t.successSoft : t.dangerSoft }}
          role="status"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold" style={{ color: positivo ? t.successText : t.danger }}>
              {positivo ? "Sobra" : "Falta"}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: t.text }}>
              {positivo ? "o que fica no fim do mês, depois de pagar tudo" : "o que falta para pagar tudo no fim do mês"}
            </p>
          </div>
          <p className="font-num text-xl font-bold shrink-0 whitespace-nowrap" style={{ color: positivo ? t.successText : t.danger }}>
            {fmtBRL(Math.abs(sobra))}
          </p>
        </div>
      </div>

      {/* Issue #81: no modo simples, as horas paradas numa frase, sem a DRE. */}
      {horasParadas?.custoHorasParadas > 0.005 && (
        <p className="text-xs mt-3" style={{ color: t.text }}>
          Sua agenda usa {fmtPct(horasParadas.ocupacaoTotalPct, 0)} das horas do mês. As{" "}
          <span className="font-num">{fmtHoras(horasParadas.horasParadas)}</span> paradas custam{" "}
          <strong className="font-num">{fmtBRL(horasParadas.custoHorasParadas)}</strong> em contas fixas, e por isso sobra menos do que a
          margem de cada serviço promete.
          <Ajuda
            faq="horas-paradas"
            texto="Horas paradas são as horas em que daria para atender, mas não há atendimento planejado. Para sobrar mais, o caminho é ocupar essas horas."
          />
        </p>
      )}

      <div className="mt-4 pt-3" style={{ borderTop: `1px solid ${t.border}` }}>
        <p className="text-sm font-semibold" style={{ color: t.text }}>
          Para não ter prejuízo
          <Ajuda
            faq="ponto-de-equilibrio"
            texto="O mínimo que o negócio precisa faturar no mês para pagar todas as contas, sem sobrar nem faltar."
          />
        </p>
        {temMinimo ? (
          <p className="text-sm mt-1" style={{ color: t.text }}>
            Fature pelo menos <strong className="font-num">{fmtBRL(pontoEquilibrioMes)}</strong> por mês, cerca de{" "}
            <strong className="font-num">{fmtBRL(pontoEquilibrioSemanal(pontoEquilibrioMes))}</strong> por semana.
            {/* Issue #84: o equilíbrio do conjunto, em atendimentos, pelo mix de serviços. */}
            {Number.isFinite(atendimentosEquilibrio) && atendimentosEquilibrio > 0 && (
              <>
                {" "}
                Com o seu mix de serviços, isso dá cerca de <strong className="font-num">{Math.ceil(atendimentosEquilibrio)}</strong>{" "}
                atendimentos no mês.
              </>
            )}
          </p>
        ) : (
          <p className="text-xs mt-1" style={{ color: t.textMuted }}>
            Ainda não dá para calcular: cadastre na Calculadora serviços com preço maior que o custo de cada atendimento.
          </p>
        )}
      </div>
    </div>
  );
}
