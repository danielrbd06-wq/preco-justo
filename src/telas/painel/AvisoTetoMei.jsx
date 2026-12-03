/* Painel (Issue #103): faturamento planejado do ano contra o teto do MEI, que muda com a
   LC 238/2026 (R$ 81 mil em 2026, R$ 110 mil em 2027, R$ 140 mil a partir de 2028).
   Discreto enquanto cabe com folga; amarelo a partir de 80%; vermelho acima do teto. */
import { AlertTriangle, Landmark } from "lucide-react";
import { fmtBRL, fmtPct } from "../../calculos.js";
import { Ajuda } from "../../componentes/campos.jsx";
import { useT } from "../../tema.js";

export function AvisoTetoMei({ situacao, comProdutos = false }) {
  const t = useT();
  const { ano, teto, faturamentoAnual, pct, nivel, tetoProximoAno, acimaProximoAno } = situacao;
  const cores =
    nivel === "acima"
      ? { fundo: t.dangerSoft, texto: t.danger }
      : nivel === "atencao"
        ? { fundo: t.warningSoft, texto: t.warningText }
        : { fundo: t.surfaceAlt, texto: t.textMuted };
  const Icone = nivel === "ok" ? Landmark : AlertTriangle;
  const titulo = nivel === "acima" ? "Acima do teto do MEI" : nivel === "atencao" ? "Perto do teto do MEI" : "Teto do MEI";

  return (
    <div className="pop-in rounded-2xl p-4 flex gap-2.5 items-start" style={{ background: cores.fundo, color: cores.texto }} role="note">
      <Icone size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0 text-sm">
        <p className="font-semibold">
          {titulo}
          <Ajuda
            faq="teto-mei"
            texto="O MEI só pode faturar até um limite por ano. O app multiplica por 12 o faturamento planejado do mês e compara com o teto do ano."
          />
        </p>
        <p className="mt-1">
          O faturamento planejado dá <span className="font-num font-semibold">{fmtBRL(faturamentoAnual)}</span> no ano, {fmtPct(pct, 0)} do
          teto de {ano} (<span className="font-num">{fmtBRL(teto)}</span>).
          {nivel === "acima" && " Passar do teto tira o negócio do MEI e muda o imposto: converse com seu contador."}
          {nivel === "atencao" && " Converse com seu contador antes de passar do teto."}
        </p>
        {tetoProximoAno && (
          <p className="text-xs mt-1">
            Em {ano + 1}, o teto passa a <span className="font-num">{fmtBRL(tetoProximoAno)}</span> (Lei Complementar nº 238/2026)
            {nivel === "ok" ? "." : acimaProximoAno ? ", e esse faturamento também passaria dele." : ", e esse faturamento caberia nele."}
          </p>
        )}
        {/* Issue #109: a venda prevista de produtos já entra no faturamento planejado. */}
        {nivel !== "ok" && (
          <p className="text-xs mt-1">
            {comProdutos
              ? "A conta já inclui a venda de produtos prevista no Estoque."
              : "Se você vende produtos, cadastre a previsão de vendas no Estoque: elas também contam para o teto."}
          </p>
        )}
      </div>
    </div>
  );
}
