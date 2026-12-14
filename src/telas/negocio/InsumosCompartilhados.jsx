/* Aba Negócio: item do catálogo de insumos compartilhados.
   Saiu do Negocio.jsx na Issue #130, com o código igual. */

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { fmtBRL, N, precoUnitarioItem } from "../../calculos.js";
import { CAMPO, Campo, CampoMoeda } from "../../componentes/campos.jsx";
import { useT } from "../../tema.js";

/* Item do catálogo de insumos COMPARTILHADOS (nível negócio) — mesma ideia    */
/* do item de custo variável, só que sem "valor direto" (tem que ser          */
/* quantificável pra poder ser compartilhado) e sem "quanto usa por           */
/* atendimento" (isso agora é decidido em CADA serviço que referenciar).      */
export function ItemInsumoCompartilhado({ item, onChange, onRemove }) {
  const t = useT();
  const [caixaAberta, setCaixaAberta] = useState(!!(item.embalagens || item.unidadesPorEmbalagem));
  const modo = item.modo || "duracao";
  const setCampo = (campo, valor) => onChange({ ...item, [campo]: valor });
  const inputEst = { background: t.surface, border: `1px solid ${t.border}`, color: t.text };

  return (
    <div className="rounded-xl p-2.5" style={{ background: t.surfaceAlt }}>
      <div className="flex gap-2 items-center">
        <input
          className={`${CAMPO} min-w-0`}
          style={inputEst}
          placeholder="ex: shampoo"
          value={item.nome}
          onChange={(e) => setCampo("nome", e.target.value)}
        />
        <button
          type="button"
          onClick={onRemove}
          className="btn-press touch-target-48 shrink-0"
          style={{ color: t.danger }}
          aria-label="Remover insumo"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="flex gap-1 mt-2 p-0.5 rounded-lg" style={{ background: t.surface, border: `1px solid ${t.border}` }} role="tablist">
        {[
          { id: "duracao", label: "Por duração" },
          { id: "unidade", label: "Por unidade" },
        ].map((m) => (
          <button
            type="button"
            key={m.id}
            role="tab"
            aria-selected={modo === m.id}
            onClick={() => setCampo("modo", m.id)}
            className="btn-press flex-1 rounded-md py-1 text-[10.5px] font-medium"
            style={{ background: modo === m.id ? t.primaryText : "transparent", color: modo === m.id ? t.onPrimary : t.textMuted }}
          >
            {m.label}
          </button>
        ))}
      </div>

      {modo === "duracao" && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Campo label="Valor da compra">
            <CampoMoeda value={item.valorCompra} onChange={(v) => setCampo("valorCompra", v)} />
          </Campo>
          <Campo label="Dura quanto tempo?">
            <div className="flex gap-1">
              <input
                className={`${CAMPO} font-num`}
                style={{ ...inputEst, width: 54 }}
                type="number"
                min="0"
                value={item.duracaoValor || ""}
                onChange={(e) => setCampo("duracaoValor", e.target.value)}
              />
              <select
                value={item.duracaoUnidade || "dias"}
                onChange={(e) => setCampo("duracaoUnidade", e.target.value)}
                className="rounded-xl px-1.5 text-xs"
                style={inputEst}
              >
                <option value="dias">dias</option>
                <option value="semanas">semanas</option>
                <option value="meses">meses</option>
              </select>
            </div>
          </Campo>
        </div>
      )}

      {modo === "unidade" && (
        <div className="mt-2 space-y-2">
          <label className="flex items-center gap-1.5 text-[11px]" style={{ color: t.textMuted }}>
            <input type="checkbox" checked={caixaAberta} onChange={(e) => setCaixaAberta(e.target.checked)} />
            comprei em caixa/pacote fechado
          </label>
          {caixaAberta ? (
            <div className="grid grid-cols-3 gap-2">
              <Campo label="Valor pago">
                <CampoMoeda value={item.valorCompra} onChange={(v) => setCampo("valorCompra", v)} />
              </Campo>
              <Campo label="Nº de embalagens">
                <input
                  className={`${CAMPO} font-num`}
                  style={inputEst}
                  type="number"
                  min="0"
                  value={item.embalagens || ""}
                  onChange={(e) =>
                    onChange({ ...item, embalagens: e.target.value, quantidadeComprada: N(e.target.value) * N(item.unidadesPorEmbalagem) })
                  }
                />
              </Campo>
              <Campo label="Unid. por embalagem">
                <input
                  className={`${CAMPO} font-num`}
                  style={inputEst}
                  type="number"
                  min="0"
                  value={item.unidadesPorEmbalagem || ""}
                  onChange={(e) =>
                    onChange({ ...item, unidadesPorEmbalagem: e.target.value, quantidadeComprada: N(item.embalagens) * N(e.target.value) })
                  }
                />
              </Campo>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Campo label="Valor pago">
                <CampoMoeda value={item.valorCompra} onChange={(v) => setCampo("valorCompra", v)} />
              </Campo>
              <Campo label="Quantidade comprada">
                <input
                  className={`${CAMPO} font-num`}
                  style={inputEst}
                  type="number"
                  min="0"
                  value={item.quantidadeComprada || ""}
                  onChange={(e) => setCampo("quantidadeComprada", e.target.value)}
                />
              </Campo>
            </div>
          )}
          {N(item.quantidadeComprada) > 0 && (
            <p className="text-[11px]" style={{ color: t.textMuted }}>
              preço unitário:{" "}
              <b className="font-num" style={{ color: t.text }}>
                {fmtBRL(precoUnitarioItem(item))}
              </b>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
