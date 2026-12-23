export type FeishuChannelId = "teste" | "base" | "franquia";

export interface FeishuWebhookEntry {
  url: string;
  secret?: string;
}

export type FeishuWebhookConfig = Record<FeishuChannelId, FeishuWebhookEntry>;

const STORAGE_KEY = "jt_feishu_webhooks_v1";

export const EMPTY_WEBHOOK_CONFIG: FeishuWebhookConfig = {
  teste: { url: "", secret: "" },
  base: { url: "", secret: "" },
  franquia: { url: "", secret: "" },
};

export function loadFeishuWebhooks(): FeishuWebhookConfig {
  if (typeof window === "undefined") return { ...EMPTY_WEBHOOK_CONFIG };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_WEBHOOK_CONFIG };
    const parsed = JSON.parse(raw) as Partial<FeishuWebhookConfig>;
    return {
      teste: { url: parsed.teste?.url || "", secret: parsed.teste?.secret || "" },
      base: { url: parsed.base?.url || "", secret: parsed.base?.secret || "" },
      franquia: {
        url: parsed.franquia?.url || "",
        secret: parsed.franquia?.secret || "",
      },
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

export async function sendToFeishuWebhook(params: {
  webhookUrl: string;
  secret?: string;
  title?: string;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch("/api/feishu/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    error?: string;
  };
  return { ok: Boolean(res.ok && data.ok), error: data.error };
}
