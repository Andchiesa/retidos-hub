export type FeishuChannelId = "teste" | "rm_auto";

export const FEISHU_RMS = ["Assis", "Aurélio", "Sunny", "Willie"] as const;
export type FeishuRmName = (typeof FEISHU_RMS)[number];

export interface FeishuWebhookEntry {
  url: string;
  secret?: string;
}

export interface FeishuRmWebhooks {
  base: FeishuWebhookEntry;
  franquia: FeishuWebhookEntry;
}

export interface FeishuWebhookConfig {
  teste: FeishuWebhookEntry;
  rms: Record<FeishuRmName, FeishuRmWebhooks>;
  appId?: string;
  appSecret?: string;
}

const STORAGE_KEY = "jt_feishu_webhooks_v2";

function emptyRm(): FeishuRmWebhooks {
  return {
    base: { url: "", secret: "" },
    franquia: { url: "", secret: "" },
  };
}

export const EMPTY_WEBHOOK_CONFIG: FeishuWebhookConfig = {
  teste: { url: "", secret: "" },
  rms: {
    Assis: emptyRm(),
    Aurélio: emptyRm(),
    Sunny: emptyRm(),
    Willie: emptyRm(),
  },
  appId: "",
  appSecret: "",
};

export function loadFeishuWebhooks(): FeishuWebhookConfig {
  if (typeof window === "undefined") return { ...EMPTY_WEBHOOK_CONFIG };
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem("jt_feishu_webhooks_v1");
    if (!raw) return { ...EMPTY_WEBHOOK_CONFIG };
    const parsed = JSON.parse(raw) as Partial<FeishuWebhookConfig>;
    return {
      teste: { url: parsed.teste?.url || "", secret: parsed.teste?.secret || "" },
      rms: {
        Assis: {
          base: {
            url: parsed.rms?.Assis?.base?.url || "",
            secret: parsed.rms?.Assis?.base?.secret || "",
          },
          franquia: {
            url: parsed.rms?.Assis?.franquia?.url || "",
            secret: parsed.rms?.Assis?.franquia?.secret || "",
          },
        },
        Aurélio: {
          base: {
            url: parsed.rms?.Aurélio?.base?.url || "",
            secret: parsed.rms?.Aurélio?.base?.secret || "",
          },
          franquia: {
            url: parsed.rms?.Aurélio?.franquia?.url || "",
            secret: parsed.rms?.Aurélio?.franquia?.secret || "",
          },
        },
        Sunny: {
          base: {
            url: parsed.rms?.Sunny?.base?.url || "",
            secret: parsed.rms?.Sunny?.base?.secret || "",
          },
          franquia: {
            url: parsed.rms?.Sunny?.franquia?.url || "",
            secret: parsed.rms?.Sunny?.franquia?.secret || "",
          },
        },
        Willie: {
          base: {
            url: parsed.rms?.Willie?.base?.url || "",
            secret: parsed.rms?.Willie?.base?.secret || "",
          },
          franquia: {
            url: parsed.rms?.Willie?.franquia?.url || "",
            secret: parsed.rms?.Willie?.franquia?.secret || "",
          },
        },
      },
      appId: parsed.appId || "",
      appSecret: parsed.appSecret || "",
    };
  } catch {
    return { ...EMPTY_WEBHOOK_CONFIG };
  }
}

export function saveFeishuWebhooks(config: FeishuWebhookConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function matchFeishuRmName(rm: string): FeishuRmName | null {
  const norm = rm
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (norm.includes("assis")) return "Assis";
  if (norm.includes("aurelio")) return "Aurélio";
  if (norm.includes("sunny")) return "Sunny";
  if (norm.includes("willie")) return "Willie";
  return null;
}

export async function sendToFeishuWebhook(params: {
  webhookUrl: string;
  secret?: string;
  title?: string;
  text: string;
  images?: string[];
  mentionUsers?: Array<{ name: string; email: string }>;
  attachment?: { fileName: string; base64: string };
  appId?: string;
  appSecret?: string;
}): Promise<{
  ok: boolean;
  imagesSent?: number;
  fileSent?: boolean;
  error?: string;
}> {
  const res = await fetch("/api/feishu/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    imagesSent?: number;
    fileSent?: boolean;
    error?: string;
  };
  return {
    ok: Boolean(res.ok && data.ok),
    imagesSent: data.imagesSent,
    fileSent: data.fileSent,
    error: data.error,
  };
}

export async function sendFileToFeishuChat(params: {
  chatId: string;
  fileName: string;
  bytes: Uint8Array;
  appId?: string;
  appSecret?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const form = new FormData();
  form.append("chatId", params.chatId);
  if (params.appId) form.append("appId", params.appId);
  if (params.appSecret) form.append("appSecret", params.appSecret);
  form.append(
    "file",
    new Blob([params.bytes.buffer as ArrayBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    params.fileName
  );

  const res = await fetch("/api/feishu/send-file", {
    method: "POST",
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  };
  return { ok: Boolean(res.ok && data.ok), error: data.error };
}
