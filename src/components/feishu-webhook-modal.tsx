"use client";

import React, { useEffect, useState } from "react";
import { Check, Send, Settings2, ShieldCheck, X } from "lucide-react";
import {
  EMPTY_WEBHOOK_CONFIG,
  FeishuChannelId,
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

const CHANNELS: Array<{
  id: FeishuChannelId;
  title: string;
  desc: string;
  badge: string;
}> = [
  {
    id: "teste",
    title: "Grupo de Teste (Homologação)",
    desc: "Recomendado para validar os disparos antes de enviar aos grupos oficiais",
    badge: "Teste",
  },
  {
    id: "base",
    title: "Grupo Base",
    desc: "Webhook do bot personalizado do grupo de Bases",
    badge: "Base",
  },
  {
    id: "franquia",
    title: "Grupo Franquia",
    desc: "Webhook do bot personalizado do grupo de Franquias",
    badge: "Franquia",
  },
];

export function FeishuWebhookModal({
  open,
  onClose,
  onSaved,
  onNotify,
}: FeishuWebhookModalProps) {
  const [config, setConfig] = useState<FeishuWebhookConfig>(EMPTY_WEBHOOK_CONFIG);
  const [testing, setTesting] = useState<FeishuChannelId | null>(null);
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

  const updateField = (
    id: FeishuChannelId,
    field: "url" | "secret",
    value: string
  ) => {
    setConfig((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const handleSave = () => {
    saveFeishuWebhooks(config);
    onSaved?.(config);
    setSaved(true);
    onNotify("Webhooks do Feishu salvos com sucesso!");
    setTimeout(() => setSaved(false), 1800);
  };

  const handleTest = async (id: FeishuChannelId) => {
    const entry = config[id];
    if (!entry.url.trim()) {
      onNotify("Cole a URL do Webhook antes de testar.");
      return;
    }
    setTesting(id);
    setStatusMsg(null);
    const res = await sendToFeishuWebhook({
      webhookUrl: entry.url,
      secret: entry.secret,
      title: "J&T Express • Hub de Retidos",
      text: `✅ Conexão de teste confirmada (${id.toUpperCase()})!\nO disparo automático pelo Web App está ativo e pronto para uso.`,
    });
    setTesting(null);
    if (res.ok) {
      saveFeishuWebhooks(config);
      onSaved?.(config);
      setStatusMsg({
        ok: true,
        text: "Mensagem de teste enviada com sucesso no grupo do Feishu/Lark!",
      });
      onNotify("Mensagem de teste enviada no grupo do Feishu!");
    } else {
      const errText = `Falha no envio: ${res.error || "verifique a URL do Webhook"}`;
      setStatusMsg({ ok: false, text: errText });
      onNotify(errText);
    }
  };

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
                Configuração exclusiva do time de Qualidade para disparo em 1 clique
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
              As URLs ficam salvas apenas no seu navegador e o envio passa pelo
              nosso servidor seguro. Aceita links oficiais{" "}
              <code>open.feishu.cn</code>, <code>open.larksuite.com</code> e{" "}
              <code>open.larkoffice.com</code>.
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

          {CHANNELS.map((ch) => (
            <div
              key={ch.id}
              className="rounded-2xl bg-neutral-50 dark:bg-[#191922] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold">{ch.title}</p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {ch.desc}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={testing === ch.id || !config[ch.id].url.trim()}
                  onClick={() => handleTest(ch.id)}
                  className="pill-btn h-8 px-3 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-[11px] font-bold disabled:opacity-40"
                >
                  <Send className="h-3 w-3" />
                  {testing === ch.id ? "Enviando..." : "Testar"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="url"
                  value={config[ch.id].url}
                  onChange={(e) => updateField(ch.id, "url", e.target.value)}
                  placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
                  className="sm:col-span-2 h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                />
                <input
                  type="password"
                  value={config[ch.id].secret || ""}
                  onChange={(e) => updateField(ch.id, "secret", e.target.value)}
                  placeholder="Secret (opcional)"
                  className="h-9 rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
                />
              </div>
            </div>
          ))}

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
