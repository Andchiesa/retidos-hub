import crypto from "crypto";
import { NextResponse } from "next/server";

const ALLOWED_PREFIXES = [
  "https://open.feishu.cn/open-apis/bot/v2/hook/",
  "https://open.larksuite.com/open-apis/bot/v2/hook/",
  "https://open.larkoffice.com/open-apis/bot/v2/hook/",
];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      webhookUrl?: string;
      secret?: string;
      title?: string;
      text?: string;
    };

    const webhookUrl = (body.webhookUrl || "").trim();
    const text = (body.text || "").trim();
    const title = (body.title || "").trim();
    const secret = (body.secret || "").trim();

    if (
      !webhookUrl ||
      !ALLOWED_PREFIXES.some((prefix) => webhookUrl.startsWith(prefix))
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "URL de Webhook inválida. Use o link oficial do Bot Personalizado do Feishu/Lark.",
        },
        { status: 400 }
      );
    }

    if (!text) {
      return NextResponse.json(
        { ok: false, error: "Mensagem vazia." },
        { status: 400 }
      );
    }

    const payload: Record<string, unknown> = title
      ? {
          msg_type: "post",
          content: {
            post: {
              zh_cn: {
                title,
                content: text
                  .split("\n")
                  .map((line) => [{ tag: "text", text: line || " " }]),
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

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Erro interno ao enviar mensagem para o Feishu." },
      { status: 500 }
    );
  }
}
