/* Aba Negócio: enquadramento no Simples Nacional em linguagem natural.
   Saiu do Negocio.jsx na Issue #130, com o código igual. */

import { ANEXO_III, aliquotaEfetiva, fmtBRL, fmtPct, N } from "../../calculos.js";
import { CaixaSemaforo } from "../../componentes/base.jsx";
import { useT } from "../../tema.js";

/* Enquadramento no Simples Nacional em linguagem natural: em que anexo o   */
/* negócio está, por quê, quanto paga sobre cada venda e, no Anexo V, o que */
/* faltaria para chegar ao Fator R de 28%. Só usa números que o próprio     */
/* usuário informou e as tabelas da LC 123/2006 — nenhuma estimativa.       */
export function DiagnosticoSimples({ n, nd }) {
  const t = useT();
  const rbt12 = N(n.rbt12);
  const folha12 = N(n.folha12);
  const efetiva = fmtPct(nd.impostoPct, 2);
  const fatorR = fmtPct((nd.fatorR || 0) * 100);

  if (rbt12 <= 0) {
    return (
      <CaixaSemaforo tom="atencao" titulo="Falta o faturamento dos últimos 12 meses">
        <p>
          Sem ele, o app usa a alíquota da 1ª faixa do Anexo {nd.anexoUsado} ({efetiva}). Informe a receita bruta dos últimos 12 meses para
          o imposto sair exato.
        </p>
      </CaixaSemaforo>
    );
  }
  if (!nd.aliqInfo) {
    return (
      <CaixaSemaforo tom="perigo" titulo="Acima do limite do Simples Nacional">
        <p>
          {fmtBRL(rbt12)} em 12 meses passa do limite de R$ 4.800.000,00 do Simples Nacional. Por isso nenhum imposto está entrando nos
          preços. Converse com seu contador sobre o regime certo para esse faturamento.
        </p>
      </CaixaSemaforo>
    );
  }
  if (nd.anexoUsado === "III" && nd.fatorR >= 0.28) {
    return (
      <CaixaSemaforo tom="ok" titulo="Anexo III, o de imposto menor">
        <p>
          Seu Fator R é {fatorR}, acima dos 28% exigidos, então você fica no Anexo III. Você paga {efetiva} de imposto sobre cada venda, e é
          esse percentual que entra no preço dos serviços.
        </p>
      </CaixaSemaforo>
    );
  }
  if (nd.anexoUsado === "III") {
    return (
      <CaixaSemaforo tom="ok" titulo="Anexo III, pela sua atividade">
        <p>
          Seu Fator R é {fatorR}, abaixo de 28%. Mesmo assim, como sua atividade principal é de beleza, a Receita Federal entende que ela
          fica no Anexo III (Solução de Consulta Cosit nº 127/2021). Você paga {efetiva} de imposto sobre cada venda.
        </p>
        <p className="text-xs" style={{ color: t.textMuted }}>
          Confirme esse enquadramento com seu contador.
        </p>
      </CaixaSemaforo>
    );
  }
  // Anexo V: mostra o caminho até o Anexo III com os números do próprio negócio.
  const infoIII = aliquotaEfetiva(rbt12, ANEXO_III);
  const efetivaIII = infoIII ? infoIII.aliqEfetiva * 100 : null;
  const folhaNecessaria = rbt12 * 0.28;
  const faltaFolha = Math.max(0, folhaNecessaria - folha12);
  const diferencaMes = efetivaIII !== null ? ((nd.impostoPct - efetivaIII) / 100) * (rbt12 / 12) : null;
  return (
    <CaixaSemaforo tom="atencao" titulo="Anexo V, o de imposto maior">
      <p>
        Seu Fator R é {fatorR}, abaixo de 28%, então você fica no Anexo V e paga {efetiva} de imposto sobre cada venda.
        {efetivaIII !== null && (
          <>
            {" "}
            No Anexo III, com o mesmo faturamento, seriam {fmtPct(efetivaIII, 2)}
            {diferencaMes > 0 && <>, cerca de {fmtBRL(diferencaMes)} a menos de imposto por mês</>}.
          </>
        )}
      </p>
      <p>
        Para chegar aos 28%, a folha de 12 meses (salários, pró-labore e encargos) precisaria somar {fmtBRL(folhaNecessaria)}:{" "}
        {fmtBRL(faltaFolha)} a mais do que hoje.
      </p>
      <p className="text-xs" style={{ color: t.textMuted }}>
        Aumentar a folha também aumenta outros custos, como o INSS sobre o pró-labore. Simule com seu contador antes de decidir.
      </p>
    </CaixaSemaforo>
  );
}
