import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const chatId = String(formData.get("chatId") || "").trim();
    const appId = String(
      formData.get("appId") || process.env.FEISHU_APP_ID || ""
    ).trim();
    const appSecret = String(
      formData.get("appSecret") || process.env.FEISHU_APP_SECRET || ""
    ).trim();
    const file = formData.get("file");

    if (!/^oc_[a-zA-Z0-9]+$/.test(chatId)) {
      return NextResponse.json(
        { ok: false, error: "ID do chat (oc_...) inválido para envio de arquivo." },
        { status: 400 }
      );
    }

    if (!appId || !appSecret) {
      return NextResponse.json(
        { ok: false, error: "App ID e App Secret obrigatórios para enviar planilha." },
        { status: 400 }
      );
    }

    if (!(file instanceof Blob)) {
      return NextResponse.json(
        { ok: false, error: "Arquivo .xlsx ausente." },
        { status: 400 }
      );
    }

    const fileName =
      "name" in file && typeof file.name === "string" && file.name
        ? file.name
        : "Retidos e Sem Mov.xlsx";

    const apiBase = "https://open.feishu.cn";

    // 1. Get tenant_access_token
    const authRes = await fetch(
      `${apiBase}/open-apis/auth/v3/tenant_access_token/internal`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
      }
    );
    const authData = (await authRes.json().catch(() => ({}))) as {
      code?: number;
      msg?: string;
      tenant_access_token?: string;
    };
    if (!authRes.ok || authData.code !== 0 || !authData.tenant_access_token) {
      return NextResponse.json(
        {
          ok: false,
          error:
            authData.msg || `Falha ao autenticar App Feishu (HTTP ${authRes.status})`,
        },
        { status: 502 }
      );
    }
    const token = authData.tenant_access_token;

    // 2. Upload XLSX to Feishu im/v1/files
    const uploadForm = new FormData();
    uploadForm.append("file_type", "xlsx");
    uploadForm.append("file_name", fileName);
    uploadForm.append("file", file, fileName);

    const uploadRes = await fetch(`${apiBase}/open-apis/im/v1/files`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: uploadForm,
    });
    const uploadData = (await uploadRes.json().catch(() => ({}))) as {
      code?: number;
      msg?: string;
      data?: { file_key?: string };
    };
    if (!uploadRes.ok || uploadData.code !== 0 || !uploadData.data?.file_key) {
      return NextResponse.json(
        {
          ok: false,
          error:
            uploadData.msg ||
            `Falha ao subir ${fileName} (HTTP ${uploadRes.status})`,
        },
        { status: 502 }
      );
    }

    // 3. Send file message to chat_id
    const msgRes = await fetch(
      `${apiBase}/open-apis/im/v1/messages?receive_id_type=chat_id`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          receive_id: chatId,
          msg_type: "file",
          content: JSON.stringify({ file_key: uploadData.data.file_key }),
        }),
      }
    );
    const msgData = (await msgRes.json().catch(() => ({}))) as {
      code?: number;
      msg?: string;
    };
    if (!msgRes.ok || msgData.code !== 0) {
      return NextResponse.json(
        {
          ok: false,
          error:
            msgData.msg || `Falha ao enviar planilha no grupo (HTTP ${msgRes.status})`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, fileName });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Erro interno ao enviar planilha para o Feishu.",
      },
      { status: 500 }
    );
  }
}
