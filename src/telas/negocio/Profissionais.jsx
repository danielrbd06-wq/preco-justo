/* Aba Negócio: uma pessoa no cadastro de profissionais (vínculo, comissão, aluguel, parceria).
   Saiu do Negocio.jsx na Issue #130, com o código igual. */

import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import { parceiroValido, VINCULOS_PROFISSIONAL, vinculoDe } from "../../calculos.js";
import { CAMPO, Campo, CampoMoeda, CampoNumero, CampoPct } from "../../componentes/campos.jsx";
import { useT } from "../../tema.js";

/* Uma pessoa no cadastro de Profissionais (Bloco 4). O vínculo decide o que */
/* ela informa: comissionado(a) → comissão e atendimentos; dono(a) → só os   */
/* atendimentos (pesa na média com 0%); aluga cadeira → valor do aluguel.     */
export function LinhaProfissional({ p, onChange, onRemove, salaoMei = false }) {
  const t = useT();
  const vinculo = vinculoDe(p);
  const campoStyle = { background: t.surface, border: `1px solid ${t.border}`, color: t.text };
  return (
    <div className="rounded-xl p-2.5 space-y-2 fade-up" style={{ background: t.surfaceAlt }}>
      <div className="flex gap-2 items-center">
        <input
          className={`${CAMPO} min-w-0`}
          style={campoStyle}
          placeholder="Nome do profissional"
          value={p.nome}
          onChange={(e) => onChange("nome", e.target.value)}
          aria-label="Nome do profissional"
        />
        <label className="flex items-center gap-1.5 text-[11px] shrink-0" style={{ color: t.textMuted }}>
          <input type="checkbox" checked={p.ativo !== false} onChange={(e) => onChange("ativo", e.target.checked)} />
          ativo
        </label>
        <button
          type="button"
          onClick={onRemove}
          className="btn-press touch-target shrink-0"
          style={{ color: t.danger }}
          aria-label={`Remover ${p.nome || "profissional"}`}
        >
          <Trash2 size={16} />
        </button>
      </div>
      {/* "Como trabalha" em linha própria: dividindo a linha, o texto da opção era */}
      {/* cortado no celular ("Comissior", "Aluga cac").                          */}
      <Campo label="Como trabalha">
        <select className={CAMPO} style={campoStyle} value={vinculo} onChange={(e) => onChange("vinculo", e.target.value)}>
          {VINCULOS_PROFISSIONAL.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
      </Campo>
      <div className="grid grid-cols-2 gap-2">
        {vinculo === "comissao" && (
          <CampoPct
            label="Comissão"
            value={p.comissaoPct ?? ""}
            onChange={(v) => onChange("comissaoPct", v)}
            ajuda="O percentual do preço de cada serviço que vai para essa pessoa."
            faq="comissao-parceiros"
          />
        )}
        {vinculo === "parceiro" && (
          <CampoPct
            label="Cota-parte do parceiro"
            value={p.comissaoPct ?? ""}
            onChange={(v) => onChange("comissaoPct", v)}
            ajuda="O percentual de cada serviço que fica com o profissional-parceiro, como está no contrato de parceria. Essa parte não entra na receita do salão."
            faq="salao-parceiro"
          />
        )}
        {vinculo === "aluguel" ? (
          <Campo
            label="Aluguel por mês"
            ajuda="Quanto essa pessoa paga por mês para usar a cadeira. Entra como receita do salão e reduz o custo fixo que os seus serviços precisam cobrir."
          >
            <CampoMoeda value={p.aluguelMes} onChange={(v) => onChange("aluguelMes", v)} />
          </Campo>
        ) : (
          <Campo
            label="Atendimentos/mês"
            ajuda="Mais ou menos quantos atendimentos essa pessoa faz por mês. Serve de peso na comissão média: quem atende mais pesa mais."
          >
            <CampoNumero value={p.atendimentosMes ?? ""} placeholder="aprox." onChange={(v) => onChange("atendimentosMes", v)} />
          </Campo>
        )}
      </div>
      {vinculo === "aluguel" && (
        <p className="text-[11px]" style={{ color: t.textMuted }}>
          Quem aluga cadeira fica com o valor dos próprios serviços: não entra na comissão média nem deve ser contado no número de
          profissionais da Capacidade produtiva.
        </p>
      )}
      {/* Bloco 11: requisitos para a cota-parte sair da receita do salão. */}
      {vinculo === "parceiro" && (
        <div className="space-y-1.5">
          <label className="flex items-start gap-2 text-xs" style={{ color: t.text }}>
            <input type="checkbox" className="mt-0.5" checked={!!p.temCnpj} onChange={(e) => onChange("temCnpj", e.target.checked)} />
            <span>Tem CNPJ (MEI ou microempresa)</span>
          </label>
          <label className="flex items-start gap-2 text-xs" style={{ color: t.text }}>
            <input
              type="checkbox"
              className="mt-0.5"
              checked={!!p.contratoHomologado}
              onChange={(e) => onChange("contratoHomologado", e.target.checked)}
            />
            <span>Contrato de parceria escrito e homologado no sindicato (ou, sem sindicato, no Ministério do Trabalho)</span>
          </label>
          {salaoMei ? (
            <p className="text-[11px] flex items-start gap-1" style={{ color: t.danger }}>
              <AlertTriangle size={12} className="mt-0.5 shrink-0" />
              <span>Salão MEI não pode ser salão-parceiro. A cota-parte entra nas contas como comissão comum.</span>
            </p>
          ) : parceiroValido(p) ? (
            <p className="text-[11px] flex items-start gap-1" style={{ color: t.successText }}>
              <CheckCircle2 size={12} className="mt-0.5 shrink-0" />
              <span>A cota-parte fica fora da receita do salão: o imposto e a taxa da maquininha caem na proporção.</span>
            </p>
          ) : (
            <p className="text-[11px] flex items-start gap-1" style={{ color: t.warningText }}>
              <AlertTriangle size={12} className="mt-0.5 shrink-0" />
              <span>Sem CNPJ e contrato homologado, a cota-parte entra nas contas como comissão comum.</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
