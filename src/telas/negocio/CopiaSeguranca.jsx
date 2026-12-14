/* Aba Negócio: baixar e restaurar a cópia de segurança.
   Saiu do Negocio.jsx na Issue #130, com o código igual. */

import { AlertTriangle, Download, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { excluirComFallback, lerComFallback, listarComFallback, salvarComFallback } from "../../armazenamento.js";
import { useToast } from "../../componentes/base.jsx";
import { SecaoColapsavel } from "../../componentes/campos.jsx";
import { baixarCopiaSeguranca } from "../../componentes/salvamento.jsx";
import { lerCopia } from "../../copiaSeguranca.js";
import { useT } from "../../tema.js";

export function CopiaSeguranca({ soRestaurar = false }) {
  const t = useT();
  const { show, node: toastNode } = useToast();
  const [ultima, setUltima] = useState(null);
  const [baixando, setBaixando] = useState(false);
  const [lida, setLida] = useState(null); // resultado de lerCopia, aguardando confirmação
  const [erro, setErro] = useState(null);
  const [restaurando, setRestaurando] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    lerComFallback("app:ultima-copia").then((v) => setUltima(v || null));
  }, []);

  const baixar = async () => {
    setBaixando(true);
    setErro(null);
    const agora = await baixarCopiaSeguranca();
    setUltima(agora.toISOString());
    setBaixando(false);
    show("Cópia baixada. Guarde o arquivo num lugar seguro.");
  };

  const escolherArquivo = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro(null);
    const r = lerCopia(await arquivo.text());
    if (!r.ok) {
      setErro(r.erro);
      setLida(null);
      return;
    }
    setLida(r);
  };

  const restaurar = async () => {
    setRestaurando(true);
    // Apaga só o que não está na cópia; o resto é sobrescrito logo abaixo.
    const atuais = await listarComFallback("");
    atuais
      .filter((chave) => !(chave in lida.dados))
      .forEach((chave) => {
        excluirComFallback(chave);
      });
    Object.entries(lida.dados).forEach(([chave, valor]) => {
      salvarComFallback(chave, valor);
    });
    setTimeout(() => window.location.reload(), 400);
  };

  const fmtData = (iso) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");
  const resumo = lida?.resumo;
  const partes = resumo
    ? [
        resumo.temNegocio && "negócio configurado",
        resumo.servicos > 0 && `${resumo.servicos} serviço${resumo.servicos > 1 ? "s" : ""}`,
        resumo.fechamentos > 0 && `${resumo.fechamentos} fechamento${resumo.fechamentos > 1 ? "s" : ""} do mês`,
        resumo.produtos > 0 && `${resumo.produtos} produto${resumo.produtos > 1 ? "s" : ""}`,
        resumo.concorrentes > 0 && `${resumo.concorrentes} concorrente${resumo.concorrentes > 1 ? "s" : ""}`,
      ].filter(Boolean)
    : [];

  const inputArquivo = (
    <input
      ref={inputRef}
      type="file"
      accept="application/json,.json"
      className="hidden"
      onChange={escolherArquivo}
      aria-label="Arquivo da cópia de segurança"
    />
  );
  const avisoErro = erro && (
    <div
      className="pop-in flex gap-2 items-start rounded-xl p-2.5 mt-2 text-xs"
      role="alert"
      style={{ background: t.dangerSoft, color: t.danger }}
    >
      <AlertTriangle size={14} className="mt-0.5 shrink-0" />
      <span>{erro}</span>
    </div>
  );
  const confirmacao = lida && (
    <div className="pop-in rounded-xl p-3 mt-2 text-xs space-y-2 text-left" style={{ background: t.warningSoft, color: t.warningText }}>
      <p className="font-semibold">
        Cópia de {fmtData(lida.criadaEm) || "data desconhecida"}
        {lida.versaoApp ? ` (versão ${lida.versaoApp})` : ""}
      </p>
      <p style={{ color: t.text }}>Contém: {partes.length > 0 ? partes.join(", ") : "dados do app"}.</p>
      <p>
        Restaurar <b>substitui todos os dados atuais deste aparelho</b> pelos da cópia. Se quiser guardar os atuais, baixe uma cópia antes.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={restaurar}
          disabled={restaurando}
          className="btn-press touch-target inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold"
          style={{ background: t.danger, color: t.onDanger }}
        >
          {restaurando && (
            <span
              className="inline-block w-3 h-3 rounded-full border-2 border-current border-r-transparent animate-spin"
              aria-hidden="true"
            />
          )}
          {restaurando ? "Restaurando…" : "Sim, restaurar"}
        </button>
        {!restaurando && (
          <button type="button" onClick={() => setLida(null)} className="btn-press touch-target underline" style={{ color: t.textMuted }}>
            Cancelar
          </button>
        )}
      </div>
    </div>
  );

  // No primeiro acesso (aparelho novo ou dados apagados): só restaurar.
  if (soRestaurar) {
    return (
      <div className="mt-3 text-center">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={restaurando}
          className="btn-press touch-target text-xs underline underline-offset-2"
          style={{ color: t.textMuted }}
        >
          Já usa o app em outro aparelho? Restaure uma cópia de segurança
        </button>
        {inputArquivo}
        {avisoErro}
        {confirmacao}
      </div>
    );
  }

  return (
    <SecaoColapsavel
      titulo="Cópia de segurança"
      icon={ShieldCheck}
      resumo={ultima ? `última: ${fmtData(ultima)}` : "nenhuma ainda"}
      ajuda="Seus dados ficam guardados só neste aparelho. A cópia é um arquivo com tudo: dá para guardar e restaurar aqui ou em outro celular ou computador."
    >
      <p className="text-[11px] mb-2" style={{ color: t.textMuted }}>
        Baixe uma cópia de vez em quando, por exemplo depois de cada fechamento do mês, e guarde num lugar seguro (seu e-mail ou Google
        Drive). O arquivo tem os números do seu negócio: não compartilhe.
      </p>
      <div className="flex gap-2 flex-wrap">
        <button
          type="button"
          onClick={baixar}
          disabled={baixando}
          className="btn-press touch-target inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
          style={{ background: t.primaryText, color: t.onPrimary, opacity: baixando ? 0.8 : 1 }}
        >
          {baixando ? (
            <span
              className="inline-block w-3 h-3 rounded-full border-2 border-current border-r-transparent animate-spin"
              aria-hidden="true"
            />
          ) : (
            <Download size={14} />
          )}
          {baixando ? "Preparando…" : "Baixar cópia"}
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={restaurando}
          className="btn-press touch-target inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
          style={{ background: t.surfaceAlt, color: t.text, border: `1px solid ${t.border}` }}
        >
          Restaurar de uma cópia
        </button>
        {inputArquivo}
      </div>
      {avisoErro}
      {confirmacao}
      {toastNode}
    </SecaoColapsavel>
  );
}
