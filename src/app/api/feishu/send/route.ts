import crypto from "crypto";
import { NextResponse } from "next/server";

const ALLOWED_PREFIXES = [
  "https://open.feishu.cn/open-apis/bot/v2/hook/",
  "https://open.larksuite.com/open-apis/bot/v2/hook/",
  "https://open.larkoffice.com/open-apis/bot/v2/hook/",
];

function getApiBase(webhookUrl: string): string {
  try {
    const u = new URL(webhookUrl);
    return `${u.protocol}//${u.host}`;
  } catch {
    return "https://open.feishu.cn";
  }
}

async function getTenantAccessToken(
  apiBase: string,
  appId: string,
  appSecret: string
): Promise<string> {
  const res = await fetch(
    `${apiBase}/open-apis/auth/v3/tenant_access_token/internal`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
    }
  );
  const data = (await res.json().catch(() => ({}))) as {
    code?: number;
    msg?: string;
    tenant_access_token?: string;
  };
  if (!res.ok || data.code !== 0 || !data.tenant_access_token) {
    throw new Error(
      data.msg || `Falha ao autenticar App Feishu (HTTP ${res.status})`
    );
  }
  return data.tenant_access_token;
}

async function uploadImageToFeishu(
  apiBase: string,
  token: string,
  dataUrl: string,
  index: number
): Promise<string> {
  const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  const buffer = Buffer.from(base64, "base64");
  const form = new FormData();
  form.append("image_type", "message");
  form.append(
    "image",
    new Blob([buffer], { type: "image/png" }),
    `reporte-${index + 1}.png`
  );

  const res = await fetch(`${apiBase}/open-apis/im/v1/images`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as {
    code?: number;
    msg?: string;
    data?: { image_key?: string };
  };
  if (!res.ok || data.code !== 0 || !data.data?.image_key) {
    throw new Error(
      data.msg || `Falha ao subir imagem ${index + 1} (HTTP ${res.status})`
    );
  }
  return data.data.image_key;
}

async function resolveOpenIdsByEmail(
  apiBase: string,
  token: string,
  emails: string[]
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (emails.length === 0) return map;
  try {
    const res = await fetch(
      `${apiBase}/open-apis/contact/v3/users/batch_get_id?user_id_type=open_id`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ emails }),
      }
    );
    const data = (await res.json().catch(() => ({}))) as {
      code?: number;
      data?: { user_list?: Array<{ email?: string; user_id?: string }> };
    };
    if (res.ok && data.code === 0 && Array.isArray(data.data?.user_list)) {
      for (const u of data.data.user_list) {
        if (u.email && u.user_id) {
          map.set(u.email.toLowerCase(), u.user_id);
        }
      }
    }
  } catch {
    // non-fatal: fall back to plain @text
  }
  return map;
}

async function uploadFileToFeishu(
  apiBase: string,
  token: string,
  fileName: string,
  base64: string
): Promise<string> {
  const cleanB64 = base64.includes(",") ? base64.split(",")[1] : base64;
  const buffer = Buffer.from(cleanB64, "base64");
  const form = new FormData();
  form.append("file_type", "xlsx");
  form.append("file_name", fileName);
  form.append(
    "file",
    new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    fileName
  );

  const res = await fetch(`${apiBase}/open-apis/im/v1/files`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as {
    code?: number;
    msg?: string;
    data?: { file_key?: string };
  };
  if (!res.ok || data.code !== 0 || !data.data?.file_key) {
    throw new Error(
      data.msg || `Falha ao subir planilha ${fileName} (HTTP ${res.status})`
    );
  }
  return data.data.file_key;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      webhookUrl?: string;
      secret?: string;
      title?: string;
      text?: string;
      images?: string[];
      mentionUsers?: Array<{ name: string; email: string }>;
      attachment?: { fileName: string; base64: string };
      appId?: string;
      appSecret?: string;
    };

    const webhookUrl = (body.webhookUrl || "").trim();
    const text = (body.text || "").trim();
    const title = (body.title || "").trim();
    const secret = (body.secret || "").trim();
    const images = Array.isArray(body.images) ? body.images.slice(0, 6) : [];
    const mentionUsers = Array.isArray(body.mentionUsers)
      ? body.mentionUsers.filter((u) => u?.name && u?.email)
      : [];
    const appId = (body.appId || process.env.FEISHU_APP_ID || "").trim();
    const appSecret = (
      body.appSecret ||
      process.env.FEISHU_APP_SECRET ||
      ""
    ).trim();

    const isChatId = /^oc_[a-zA-Z0-9]+$/.test(webhookUrl);
    const isWebhookUrl = ALLOWED_PREFIXES.some((prefix) =>
      webhookUrl.startsWith(prefix)
    );

    if (!webhookUrl || (!isWebhookUrl && !isChatId)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Destino inválido. Cole a URL oficial do Webhook (https://open.feishu.cn/...) ou o ID do chat do grupo (oc_...).",
        },
        { status: 400 }
      );
    }

    if (isChatId && (!appId || !appSecret)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Para enviar via ID do chat (oc_...), preencha o App ID e App Secret do seu App Feishu.",
        },
        { status: 400 }
      );
    }

    if (!text && images.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Mensagem vazia." },
        { status: 400 }
      );
    }

    const imageKeys: string[] = [];
    let openIdMap = new Map<string, string>();
    let cachedToken = "";
    const apiBase = isWebhookUrl ? getApiBase(webhookUrl) : "https://open.feishu.cn";

    if (
      (isChatId || images.length > 0 || mentionUsers.length > 0) &&
      appId &&
      appSecret
    ) {
      cachedToken = await getTenantAccessToken(apiBase, appId, appSecret);
      if (mentionUsers.length > 0) {
        openIdMap = await resolveOpenIdsByEmail(
          apiBase,
          cachedToken,
          mentionUsers.map((u) => u.email)
        );
      }
      for (let i = 0; i < images.length; i++) {
        const key = await uploadImageToFeishu(apiBase, cachedToken, images[i], i);
        imageKeys.push(key);
      }
    }

    const postContent: Array<Array<Record<string, string>>> = text
      .split("\n")
      .map((line) => {
        if (
          openIdMap.size > 0 &&
          mentionUsers.some((u) =>
            line.toLowerCase().includes(`@${u.name.toLowerCase()}`)
          )
        ) {
          const nodes: Array<Record<string, string>> = [];
          for (const u of mentionUsers) {
            if (!line.toLowerCase().includes(`@${u.name.toLowerCase()}`)) continue;
            const oid = openIdMap.get(u.email.toLowerCase());
            if (oid) {
              nodes.push({ tag: "at", user_id: oid, user_name: u.name });
              nodes.push({ tag: "text", text: " " });
            } else {
              nodes.push({ tag: "text", text: `@${u.name} ` });
            }
          }
          if (nodes.length > 0) return nodes;
        }
        return [{ tag: "text", text: line || " " }];
      });

    for (const key of imageKeys) {
      postContent.push([{ tag: "text", text: " " }]);
      postContent.push([{ tag: "img", image_key: key }]);
    }

    if (isChatId) {
      const imRes = await fetch(
        `${apiBase}/open-apis/im/v1/messages?receive_id_type=chat_id`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${cachedToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            receive_id: webhookUrl,
            msg_type: "post",
            content: JSON.stringify({
              zh_cn: {
                ...(title ? { title } : {}),
                content: postContent,
              },
            }),
          }),
        }
      );

      const imData = (await imRes.json().catch(() => ({}))) as {
        code?: number;
        msg?: string;
      };
      if (!imRes.ok || imData.code !== 0) {
        return NextResponse.json(
          {
            ok: false,
            error:
              imData.msg ||
              `Feishu IM API retornou status ${imRes.status} (verifique se o bot está no grupo e a permissão im:message:send_as_bot está publicada)`,
          },
          { status: 502 }
        );
      }

      let fileSent = false;
      if (body.attachment?.fileName && body.attachment?.base64) {
        const fileKey = await uploadFileToFeishu(
          apiBase,
          cachedToken,
          body.attachment.fileName,
          body.attachment.base64
        );
        const fileMsgRes = await fetch(
          `${apiBase}/open-apis/im/v1/messages?receive_id_type=chat_id`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${cachedToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              receive_id: webhookUrl,
              msg_type: "file",
              content: JSON.stringify({ file_key: fileKey }),
            }),
          }
        );
        const fileMsgData = (await fileMsgRes.json().catch(() => ({}))) as {
          code?: number;
        };
        if (fileMsgRes.ok && fileMsgData.code === 0) {
          fileSent = true;
        }
      }

      return NextResponse.json({
        ok: true,
        imagesSent: imageKeys.length,
        mentionsResolved: openIdMap.size,
        fileSent,
      });
    }

    const payload: Record<string, unknown> =
      title || imageKeys.length > 0
        ? {
            msg_type: "post",
            content: {
              post: {
                zh_cn: {
                  ...(title ? { title } : {}),
                  content: postContent,
                },
              },
            },
          }
        : {
            msg_type: "text",
            content: { text },
          };

    if (secret) {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const stringToSign = `${timestamp}\n${secret}`;
      const sign = crypto
        .createHmac("sha256", stringToSign)
        .update("")
        .digest("base64");
      payload.timestamp = timestamp;
      payload.sign = sign;
    }

    const feishuRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await feishuRes.json().catch(() => ({}))) as {
      code?: number;
      StatusCode?: number;
      msg?: string;
      StatusMessage?: string;
    };

    const code = data.code ?? data.StatusCode ?? (feishuRes.ok ? 0 : 1);
    if (!feishuRes.ok || code !== 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            data.msg ||
            data.StatusMessage ||
            `Feishu retornou status ${feishuRes.status}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, imagesSent: imageKeys.length });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Erro interno ao enviar mensagem para o Feishu.";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
