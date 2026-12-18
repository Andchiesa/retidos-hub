import { createClient } from "./supabase/client";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: string;
  avatarUrl?: string;
}

const DEMO_STORAGE_KEY = "jt_hub_demo_user";

export function isDemoMode(): boolean {
  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return !hasSupabase || process.env.NEXT_PUBLIC_DEMO_MODE === "true";
}

function deriveNameFromEmail(email: string): string {
  const prefix = email.split("@")[0] || email;
  return prefix
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

export async function signInWithEmail(
  emailInput: string,
  password: string
): Promise<{ user: AuthUser | null; error: string | null }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes("@") || !password.trim()) {
    return {
      user: null,
      error: "Informe um e-mail corporativo válido e sua senha.",
    };
  }

  const supabase = createClient();

  if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return {
        user: null,
        error: "E-mail ou senha inválidos. Verifique suas credenciais.",
      };
    }

    const displayName =
      (data.user.user_metadata?.display_name as string) ||
      deriveNameFromEmail(email);
    const role =
      (data.user.user_metadata?.role as string) || "Analista de Operações";

    // Clean any oversized base64 avatar from JWT user_metadata to prevent 494 REQUEST_HEADER_TOO_LARGE
    const metaAvatar = data.user.user_metadata?.avatar_url as string | undefined;
    if (metaAvatar && metaAvatar.startsWith("data:")) {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(`jt_hub_avatar_${data.user.id}`, metaAvatar);
      }
      supabase.auth.updateUser({ data: { avatar_url: null } }).catch(() => {});
    }

    const storedAvatar =
      typeof window !== "undefined"
        ? window.localStorage.getItem(`jt_hub_avatar_${data.user.id}`) || undefined
        : undefined;

    return {
      user: {
        id: data.user.id,
        email,
        username: email.split("@")[0],
        displayName,
        role,
        avatarUrl: storedAvatar,
      },
      error: null,
    };
  }

  // Demo mode fallback before Supabase keys are configured
  const demoUser: AuthUser = {
    id: "demo-user-01",
    email,
    username: email.split("@")[0],
    displayName: deriveNameFromEmail(email),
    role: "Analista de Operações",
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoUser));
  }

  return { user: demoUser, error: null };
}

export async function signUpWithEmail(params: {
  displayName: string;
  email: string;
  password: string;
}): Promise<{ user: AuthUser | null; error: string | null; info?: string }> {
  const displayName = params.displayName.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!displayName || !email.includes("@") || password.length < 6) {
    return {
      user: null,
      error:
        "Preencha seu nome, um e-mail corporativo válido e uma senha com pelo menos 6 caracteres.",
    };
  }

  const supabase = createClient();

  if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
          username: email.split("@")[0],
          role: "Analista de Operações",
        },
      },
    });

    if (error) {
      return {
        user: null,
        error:
          error.message.includes("already registered")
            ? "Este e-mail já está cadastrado. Faça login ou clique em Esqueci minha senha."
            : error.message,
      };
    }

    if (data.user) {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        username: email.split("@")[0],
        display_name: displayName,
        role: "Analista de Operações",
      });
    }

    if (!data.session) {
      return {
        user: null,
        error: null,
        info: "Conta criada! Verifique seu e-mail corporativo para confirmar o acesso.",
      };
    }

    return {
      user: {
        id: data.user!.id,
        email,
        username: email.split("@")[0],
        displayName,
        role: "Analista de Operações",
      },
      error: null,
    };
  }

  // Demo mode fallback
  const demoUser: AuthUser = {
    id: "demo-user-01",
    email,
    username: email.split("@")[0],
    displayName,
    role: "Analista de Operações",
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoUser));
  }
  return { user: demoUser, error: null };
}

export async function sendPasswordResetEmail(
  emailInput: string
): Promise<{ ok: boolean; message: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return {
      ok: false,
      message: "Informe seu e-mail corporativo para receber o link de redefinição.",
    };
  }

  const supabase = createClient();
  if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    const redirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/login`
        : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) {
      return {
        ok: false,
        message: "Não foi possível enviar o e-mail de recuperação. Tente novamente.",
      };
    }
    return {
      ok: true,
      message: `Enviamos um link de redefinição de senha para ${email}.`,
    };
  }

  return {
    ok: true,
    message: `Modo demonstração: em produção, um link de redefinição será enviado para ${email}.`,
  };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const supabase = createClient();

  if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const email = user.email || "";
    const metaAvatar = user.user_metadata?.avatar_url as string | undefined;
    if (metaAvatar && metaAvatar.startsWith("data:")) {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(`jt_hub_avatar_${user.id}`, metaAvatar);
      }
      supabase.auth.updateUser({ data: { avatar_url: null } }).catch(() => {});
    }

    const storedAvatar =
      typeof window !== "undefined"
        ? window.localStorage.getItem(`jt_hub_avatar_${user.id}`) || undefined
        : undefined;

    return {
      id: user.id,
      email,
      username:
        (user.user_metadata?.username as string) ||
        email.split("@")[0] ||
        "usuario",
      displayName:
        (user.user_metadata?.display_name as string) ||
        deriveNameFromEmail(email) ||
        "Operador J&T",
      role: (user.user_metadata?.role as string) || "Analista de Operações",
      avatarUrl: storedAvatar,
    };
  }

  if (typeof window !== "undefined") {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      try {
        return JSON.parse(raw) as AuthUser;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function updateDisplayName(
  newName: string
): Promise<{ displayName: string; error: string | null }> {
  const cleaned = newName.trim();
  if (!cleaned) {
    return { displayName: "", error: "Informe um nome válido." };
  }

  const supabase = createClient();
  if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    const { data, error } = await supabase.auth.updateUser({
      data: { display_name: cleaned },
    });
    if (error) {
      return { displayName: cleaned, error: error.message };
    }
    if (data.user) {
      await supabase
        .from("profiles")
        .update({ display_name: cleaned, updated_at: new Date().toISOString() })
        .eq("id", data.user.id);
    }
    return { displayName: cleaned, error: null };
  }

  if (typeof window !== "undefined") {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as AuthUser;
        parsed.displayName = cleaned;
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(parsed));
      } catch {
        // ignore
      }
    }
  }
  return { displayName: cleaned, error: null };
}

export async function updateAvatarUrl(
  avatarUrl: string,
  userId?: string
): Promise<{ avatarUrl: string; error: string | null }> {
  // Store avatar locally (never inside Supabase JWT user_metadata cookie, which causes 494 REQUEST_HEADER_TOO_LARGE)
  if (typeof window !== "undefined") {
    if (userId) {
      window.localStorage.setItem(`jt_hub_avatar_${userId}`, avatarUrl);
    }
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as AuthUser;
        parsed.avatarUrl = avatarUrl;
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(parsed));
      } catch {
        // ignore
      }
    }
  }
  return { avatarUrl, error: null };
}

export async function signOutUser(): Promise<void> {
  const supabase = createClient();
  if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
    await supabase.auth.signOut();
  }
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
  }
}
