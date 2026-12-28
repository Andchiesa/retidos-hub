"use client";

import React, { useEffect, useState } from "react";
import { Check, Send, Settings2, ShieldCheck, X } from "lucide-react";
import {
  EMPTY_WEBHOOK_CONFIG,
  FEISHU_RMS,
  FeishuRmName,
  FeishuWebhookConfig,
  loadFeishuWebhooks,
  saveFeishuWebhooks,
  sendToFeishuWebhook,
} from "@/lib/feishu-webhook";

interface FeishuWebhookModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (config: FeishuWebhookConfig) => void;
  onNotify: (msg: string) => void;
}

export function FeishuWebhookModal({
  open,
  onClose,
  onSaved,
  onNotify,
}: FeishuWebhookModalProps) {
  const [config, setConfig] = useState<FeishuWebhookConfig>(EMPTY_WEBHOOK_CONFIG);
  const [activeRm, setActiveRm] = useState<FeishuRmName>("Willie");
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setConfig(loadFeishuWebhooks());
      setSaved(false);
      setStatusMsg(null);
    }
  }, [open]);

  if (!open) return null;

  const updateRmField = (
    rm: FeishuRmName,
    kind: "base" | "franquia",
    field: "url" | "secret",
    value: string
  ) => {
    setConfig((prev) => ({
      ...prev,
      rms: {
        ...prev.rms,
        [rm]: {
          ...prev.rms[rm],
          [kind]: {
            ...prev.rms[rm][kind],
            [field]: value,
          },
        },
      },
    }));
  };

  const handleSave = () => {
    saveFeishuWebhooks(config);
    onSaved?.(config);
    setSaved(true);
    onNotify("Webhooks do Feishu salvos com sucesso!");
    setTimeout(() => setSaved(false), 1800);
  };

  const handleTest = async (
    key: string,
    label: string,
    url: string,
    secret?: string
  ) => {
    if (!url.trim()) {
      setStatusMsg({
        ok: false,
        text: `Cole a URL do Webhook de "${label}" antes de testar.`,
      });
      return;
    }
    setTestingKey(key);
    setStatusMsg(null);
    const res = await sendToFeishuWebhook({
      webhookUrl: url,
      secret,
      appId: config.appId,
      appSecret: config.appSecret,
      title: "J&T Express • Hub de Retidos",
      text: `✅ Conexão de teste confirmada (${label})!\nO disparo automático pelo Web App está ativo e pronto para uso.`,
    });
    setTestingKey(null);
    if (res.ok) {
      saveFeishuWebhooks(config);
      onSaved?.(config);
      setStatusMsg({
        ok: true,
        text: `Mensagem de teste enviada com sucesso em "${label}"!`,
      });
      onNotify(`Teste enviado em ${label}!`);
    } else {
      const errText = `Falha no envio (${label}): ${
        res.error || "verifique a URL do Webhook"
      }`;
      setStatusMsg({ ok: false, text: errText });
      onNotify(errText);
    }
  };

  const rmEntry = config.rms[activeRm];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-[28px] bg-white dark:bg-[#121218] border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl jt-crimson-gradient text-white shadow-crimson-glow">
              <Settings2 className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold">
                Automação Feishu — Webhooks dos Grupos
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Configuração exclusiva do time de Qualidade (4 RMs × Bases e Franquias)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-full bg-neutral-100 dark:bg-[#1F1F28] flex items-center justify-center text-neutral-500 hover:text-[#E60012]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p>
              As URLs ou <strong>IDs de chat (<code>oc_...</code>)</strong> ficam
              salvos no seu navegador e o envio passa pelo nosso servidor seguro.
              Aceita <code>https://open.feishu.cn/...</code>,{" "}
              <code>open.larksuite.com</code>, <code>open.larkoffice.com</code>{" "}
              ou <code>oc_...</code> (App Bot).
            </p>
          </div>

          {statusMsg && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-semibold border ${
                statusMsg.ok
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                  : "bg-[#E60012]/10 border-[#E60012]/30 text-[#E60012]"
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {/* Grupo de Teste */}
          <div className="rounded-2xl bg-neutral-50 dark:bg-[#191922] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold">Grupo de Teste (Homologação)</p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Valide os disparos antes de enviar aos grupos oficiais dos RMs
                </p>
              </div>
              <button
                type="button"
                disabled={testingKey === "teste" || !config.teste.url.trim()}
                onClick={() =>
                  handleTest(
                    "teste",
                    "Grupo de Teste",
                    config.teste.url,
                    config.teste.secret
                  )
                }
                className="pill-btn h-8 px-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[11px] font-bold disabled:opacity-40"
              >
                <Send className="h-3 w-3" />
                {testingKey === "teste" ? "Enviando..." : "Testar"}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={config.teste.url}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    teste: { ...prev.teste, url: e.target.value },
                  }))
                }
                placeholder="URL do Webhook (https://...) ou ID do chat (oc_...)"
                className="sm:col-span-2 h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
              />
              <input
                type="password"
                value={config.teste.secret || ""}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    teste: { ...prev.teste, secret: e.target.value },
                  }))
                }
                placeholder="Secret (opcional)"
                className="h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
              />
            </div>
          </div>

          {/* Grupos por RM (Assis, Aurélio, Sunny, Willie) */}
          <div className="rounded-2xl bg-neutral-50 dark:bg-[#191922] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold">Grupos Oficiais por RM</p>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  Cada RM possui 2 grupos: Bases e Franquias (recebem Retidos + Sem Mov)
                </p>
              </div>
              <div className="inline-flex rounded-full bg-white dark:bg-[#121218] p-1 border border-black/[0.06] dark:border-white/[0.08]">
                {FEISHU_RMS.map((rm) => {
                  const hasAny =
                    Boolean(config.rms[rm].base.url.trim()) ||
                    Boolean(config.rms[rm].franquia.url.trim());
                  return (
                    <button
                      key={rm}
                      type="button"
                      onClick={() => setActiveRm(rm)}
                      className={`pill-btn px-3 py-1 text-[11px] font-bold gap-1.5 ${
                        activeRm === rm
                          ? "bg-[#E60012] text-white"
                          : "text-neutral-500 dark:text-neutral-400"
                      }`}
                    >
                      {rm}
                      {hasAny && (
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            activeRm === rm ? "bg-white" : "bg-emerald-500"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RM Bases */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-neutral-700 dark:text-neutral-200">
                  RM {activeRm} – Qualidade &amp; SAC | Bases
                </p>
                <button
                  type="button"
                  disabled={
                    testingKey === `${activeRm}-base` ||
                    !rmEntry.base.url.trim()
                  }
                  onClick={() =>
                    handleTest(
                      `${activeRm}-base`,
                      `RM ${activeRm} | Bases`,
                      rmEntry.base.url,
                      rmEntry.base.secret
                    )
                  }
                  className="pill-btn h-7 px-2.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[10px] font-bold disabled:opacity-40"
                >
                  <Send className="h-3 w-3" />
                  {testingKey === `${activeRm}-base` ? "..." : "Testar"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={rmEntry.base.url}
                  onChange={(e) =>
                    updateRmField(activeRm, "base", "url", e.target.value)
                  }
                  placeholder="URL do Webhook (https://...) ou ID do chat (oc_...)"
                  className="sm:col-span-2 h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                />
                <input
                  type="password"
                  value={rmEntry.base.secret || ""}
                  onChange={(e) =>
                    updateRmField(activeRm, "base", "secret", e.target.value)
                  }
                  placeholder="Secret (opcional)"
                  className="h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                />
              </div>
            </div>

            {/* RM Franquias */}
            <div className="space-y-2 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-neutral-700 dark:text-neutral-200">
                  RM {activeRm} – Qualidade &amp; SAC | Franquias
                </p>
                <button
                  type="button"
                  disabled={
                    testingKey === `${activeRm}-franquia` ||
                    !rmEntry.franquia.url.trim()
                  }
                  onClick={() =>
                    handleTest(
                      `${activeRm}-franquia`,
                      `RM ${activeRm} | Franquias`,
                      rmEntry.franquia.url,
                      rmEntry.franquia.secret
                    )
                  }
                  className="pill-btn h-7 px-2.5 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[10px] font-bold disabled:opacity-40"
                >
                  <Send className="h-3 w-3" />
                  {testingKey === `${activeRm}-franquia` ? "..." : "Testar"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={rmEntry.franquia.url}
                  onChange={(e) =>
                    updateRmField(activeRm, "franquia", "url", e.target.value)
                  }
                  placeholder="URL do Webhook (https://...) ou ID do chat (oc_...)"
                  className="sm:col-span-2 h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                />
                <input
                  type="password"
                  value={rmEntry.franquia.secret || ""}
                  onChange={(e) =>
                    updateRmField(
                      activeRm,
                      "franquia",
                      "secret",
                      e.target.value
                    )
                  }
                  placeholder="Secret (opcional)"
                  className="h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                />
              </div>
            </div>
          </div>

          {/* Feishu App Credentials for Image Upload (im:resource) */}
          <div className="rounded-2xl bg-[#FFF0F1]/60 dark:bg-[#E60012]/[0.07] border border-[#E60012]/20 p-4 space-y-3">
            <div>
              <p className="text-sm font-bold">
                Credenciais do App Feishu (Envio dos 4 Prints)
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Preencha o <strong>App ID</strong> e <strong>App Secret</strong>{" "}
                do seu app publicado (com permissão <code>im:resource</code>)
                para enviar texto + os 4 prints automaticamente em 1 clique.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={config.appId || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, appId: e.target.value }))
                }
                placeholder="App ID (ex.: cli_aba6a3226a785bc4)"
                className="h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
              />
              <input
                type="password"
                value={config.appSecret || ""}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, appSecret: e.target.value }))
                }
                placeholder="App Secret"
                className="h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-black/[0.06] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="pill-btn h-9 px-4 bg-neutral-100 dark:bg-[#1F1F28] text-neutral-600 dark:text-neutral-300 text-xs font-bold"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="pill-btn h-9 px-5 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-bold shadow-crimson-glow"
          >
            {saved ? <Check className="h-3.5 w-3.5" /> : null}
            {saved ? "Salvo!" : "Salvar Webhooks"}
          </button>
        </div>
      </div>
    </div>
  );
}
