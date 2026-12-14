/* Aba Negócio: formas de pagamento e taxa média de recebimento.
   Saiu do Negocio.jsx na Issue #130, com o código igual. */

import { AlertTriangle } from "lucide-react";
import React, { useMemo } from "react";
import { calcularTaxaRecebimento, FORMAS_PAGAMENTO, fmtBRL, fmtPct } from "../../calculos.js";
import { useT } from "../../tema.js";

/* Formas de pagamento do negócio (Bloco 5): que parte das vendas entra por  */
/* cada forma e a taxa cobrada em cada uma. Em tabela, para dar para ler as  */
/* cinco formas de uma vez e conferir se a soma fecha 100%.                  */
export function FormasPagamento({ recebimento, onChange }) {
  const t = useT();
  const calc = useMemo(() => calcularTaxaRecebimento(recebimento), [recebimento]);
  const campoStyle = { background: t.surface, border: `1px solid ${t.border}`, color: t.text };
  const entrada = (forma, campo, rotulo) => (
    <div className="flex items-center gap-1">
      <input
        className="w-full min-w-0 rounded-lg px-2 py-2 text-sm outline-none font-num text-right"
        style={campoStyle}
        type="number"
        min="0"
        max={campo === "participacaoPct" ? "100" : "99"}
        step="any"
        inputMode="decimal"
        value={recebimento?.[forma.id]?.[campo] ?? ""}
        placeholder="0"
        aria-label={`${forma.label}: ${rotulo}`}
        onChange={(e) => onChange(forma.id, campo, e.target.value)}
      />
      <span className="text-xs" style={{ color: t.textMuted }}>
        %
      </span>
    </div>
  );
  const falta = calc ? 100 - calc.soma : 100;
  return (
    <div className="space-y-3">
      <div className="grid gap-x-2 gap-y-1.5 items-center" style={{ gridTemplateColumns: "minmax(0,1fr) 4.75rem 4.75rem" }}>
        <span className="text-[11px] font-medium leading-snug self-end" style={{ color: t.textMuted }}>
          Forma
        </span>
        <span className="text-[11px] font-medium leading-snug self-end" style={{ color: t.textMuted }}>
          % das vendas
        </span>
        <span className="text-[11px] font-medium leading-snug self-end" style={{ color: t.textMuted }}>
          Taxa cobrada
        </span>
        {FORMAS_PAGAMENTO.map((f) => (
          <React.Fragment key={f.id}>
            <span className="text-xs leading-snug" style={{ color: t.text }}>
              {f.label}
            </span>
            {entrada(f, "participacaoPct", "% das vendas")}
            {f.semTaxa ? (
              <span className="text-[11px] pl-1" style={{ color: t.textMuted }}>
                sem taxa
              </span>
            ) : (
              entrada(f, "taxaPct", "taxa cobrada")
            )}
          </React.Fragment>
        ))}
        {/* Uma linha só, de ponta a ponta: com a borda em cada célula, o espaço entre */}
        {/* as colunas partia o traço em três pedaços.                                */}
        <div className="col-span-3 mt-0.5" style={{ height: 1, background: t.border }} />
        <span className="text-xs font-semibold" style={{ color: t.text }}>
          Total
        </span>
        <span className="text-xs font-semibold font-num text-right pr-4" style={{ color: calc && !calc.completo ? t.warningText : t.text }}>
          {fmtPct(calc ? calc.soma : 0, 0)}
        </span>
        <span />
      </div>

      {calc && !calc.completo && (
        <div className="pop-in flex gap-2 items-start rounded-xl p-2.5 text-xs" style={{ background: t.warningSoft, color: t.warningText }}>
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>
            As formas de pagamento somam {fmtPct(calc.soma, 0)} das vendas.{" "}
            {falta > 0 ? `Faltam ${fmtPct(falta, 0)} para fechar 100%.` : `Passou ${fmtPct(-falta, 0)} de 100%.`} Até fechar, a Calculadora
            usa a taxa informada em cada serviço.
          </span>
        </div>
      )}
      {calc?.completo && (
        <div className="pop-in rounded-xl p-3 text-xs space-y-1" style={{ background: t.primarySoft, color: t.primaryText }}>
          <p className="font-semibold">Taxa média de recebimento: {fmtPct(calc.pct, 2)}</p>
          <p style={{ color: t.text }}>
            De cada {fmtBRL(100)} vendidos, cerca de {fmtBRL(calc.pct)} ficam com a maquininha e o banco. Na Calculadora, cada serviço pode
            usar essa média no lugar de uma taxa própria.
          </p>
        </div>
      )}
      <ul className="text-[11px] space-y-1 list-disc pl-4" style={{ color: t.textMuted }}>
        <li>
          As taxas estão no extrato ou no contrato da maquininha e do banco. O Pix pode ter taxa ou não, conforme o banco e a forma de
          receber: confira.
        </li>
        <li>Crédito parcelado: se você antecipa o recebimento, use a taxa já somada à da antecipação.</li>
        <li>Mensalidade ou aluguel da maquininha é um valor fixo por mês: lance nas Contas Fixas, não aqui.</li>
      </ul>
    </div>
  );
}
