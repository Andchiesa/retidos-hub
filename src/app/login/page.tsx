"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Pause,
  Play,
  Sparkles,
  User,
} from "lucide-react";
import { JTLogo } from "@/components/jt-logo";
import { JTSplashLoader } from "@/components/jt-splash-loader";
import { CrimsonCardWebGL } from "@/components/crimson-card-webgl";
import { LanguageToggle } from "@/components/language-toggle";
import { MoltenBackdrop } from "@/components/molten-backdrop";
import { ThemeToggle } from "@/components/theme-toggle";
import { OFFICIAL_JT_TIPS } from "@/data/feishu-knowledge-tips";
import {
  isDemoMode,
  sendPasswordResetEmail,
  signInWithEmail,
  signUpWithEmail,
} from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

type AuthMode = "login" | "signup" | "reset";

export default function LoginPage() {
  const router = useRouter();
  const { lang } = useLanguage();
  const [mode, setMode] = useState<AuthMode>("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Interactive Tips Orb state (auto-rotates every 6s, same as Dashboard)
  const [tipIdx, setTipIdx] = useState(0);
  const [tipsPaused, setTipsPaused] = useState(false);
  const [orbOffset, setOrbOffset] = useState({ x: 0, y: 0 });
  const [orbPressed, setOrbPressed] = useState(false);

  useEffect(() => {
    if (tipsPaused || OFFICIAL_JT_TIPS.length <= 1) return;
    const timer = setInterval(() => {
      setTipIdx((prev) => (prev + 1) % OFFICIAL_JT_TIPS.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [tipsPaused]);

  const demo = isDemoMode();
  const activeTip = OFFICIAL_JT_TIPS[tipIdx];

  const cycleTip = (dir: 1 | -1) => {
    setTipIdx(
      (prev) =>
        (prev + dir + OFFICIAL_JT_TIPS.length) % OFFICIAL_JT_TIPS.length
    );
  };

  const handleOrbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    setOrbOffset({ x: rx * 28, y: ry * 28 });
  };

  const handleOrbPointerLeave = () => {
    setOrbOffset({ x: 0, y: 0 });
    setOrbPressed(false);
  };

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setInfoMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    if (mode === "reset") {
      const res = await sendPasswordResetEmail(email);
      setLoading(false);
      if (!res.ok) setError(res.message);
      else setInfoMessage(res.message);
      return;
    }

    if (mode === "signup") {
      const { user, error: signUpError, info } = await signUpWithEmail({
        displayName,
        email,
        password,
      });
      setLoading(false);
      if (signUpError) {
        setError(signUpError);
        return;
      }
      if (info && !user) {
        setInfoMessage(info);
        return;
      }
      setRedirecting(true);
      setTimeout(() => router.push("/dashboard"), 750);
      return;
    }

    const { user, error: authError } = await signInWithEmail(email, password);
    setLoading(false);

    if (authError || !user) {
      setError(authError || "Não foi possível entrar.");
      return;
    }

    setRedirecting(true);
    setTimeout(() => router.push("/dashboard"), 750);
  };

  if (redirecting) {
    return <JTSplashLoader />;
  }

  return (
    <main className="relative min-h-screen w-full overflow-hidden flex items-center justify-center p-4 sm:p-8 bg-[#F4F2F3] dark:bg-[#09090C]">
      {/* Interactive Molten Backdrop */}
      <MoltenBackdrop intensity="vivid" />

      {/* Top right theme toggle */}
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        {demo && (
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-[#18181F]/80 backdrop-blur-md border border-black/[0.06] dark:border-white/[0.08] px-3.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300">
            <span className="h-2 w-2 rounded-full bg-[#E60012] animate-pulse" />
            Modo Preview
          </span>
        )}
        <LanguageToggle />
        <ThemeToggle />
      </div>

      {/* Bento Split Login Container */}
      <div className="relative z-10 w-full max-w-[820px] grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* LEFT COLUMN: Frosted Glass Login + Obsidian Status Card */}
        <div className="md:col-span-6 flex flex-col gap-4">
          {/* Glass Login Card */}
          <div className="glass-panel rounded-[28px] p-7 sm:p-8 shadow-bento dark:shadow-bento-dark flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-7">
                <JTLogo variant="auto" className="h-6 w-[108px]" />
                <span className="text-xs font-semibold tracking-wide text-neutral-500 dark:text-neutral-400">
                  {lang === "zh" ? "控制中心" : "Control Hub"}
                </span>
              </div>

              <div className="flex items-center justify-between mb-6">
                <h1 className="text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
                  {mode === "login"
                    ? lang === "zh"
                      ? "登录"
                      : "Entrar"
                    : mode === "signup"
                      ? lang === "zh"
                        ? "创建账号"
                        : "Criar conta"
                      : lang === "zh"
                        ? "重置密码"
                        : "Redefinir senha"}
                </h1>
                <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E60012] opacity-60" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E60012]" />
                  </span>
                  <span>{lang === "zh" ? "内部访问" : "Acesso Interno"}</span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === "signup" && (
                  <div className="relative flex items-center">
                    <span className="absolute left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-[#23232C] text-neutral-600 dark:text-neutral-300 shadow-sm">
                      <User className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Seu nome completo"
                      autoComplete="name"
                      className="w-full h-12 rounded-full bg-white/85 dark:bg-[#1B1B22]/90 border border-black/[0.06] dark:border-white/[0.08] pl-12 pr-4 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#E60012]/40 transition"
                    />
                  </div>
                )}

                {/* Corporate Email pill input */}
                <div className="relative flex items-center">
                  <span className="absolute left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-[#23232C] text-neutral-600 dark:text-neutral-300 shadow-sm">
                    <Mail className="h-4 w-4" />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={lang === "zh" ? "企业邮箱" : "E-mail corporativo"}
                    autoComplete="email"
                    className="w-full h-12 rounded-full bg-white/85 dark:bg-[#1B1B22]/90 border border-black/[0.06] dark:border-white/[0.08] pl-12 pr-4 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#E60012]/40 transition"
                  />
                </div>

                {/* Password pill input */}
                {mode !== "reset" && (
                  <div className="relative flex items-center">
                    <span className="absolute left-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-[#23232C] text-neutral-600 dark:text-neutral-300 shadow-sm">
                      <KeyRound className="h-4 w-4" />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === "signup"
                          ? lang === "zh"
                            ? "设置密码（至少6位）"
                            : "Crie uma senha (mín. 6 caracteres)"
                          : lang === "zh"
                            ? "密码"
                            : "Senha"
                      }
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
                      }
                      className="w-full h-12 rounded-full bg-white/85 dark:bg-[#1B1B22]/90 border border-black/[0.06] dark:border-white/[0.08] pl-12 pr-20 text-sm text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#E60012]/40 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 rounded-full bg-white dark:bg-[#262630] px-2.5 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-300 hover:text-[#E60012] transition flex items-center gap-1 shadow-sm"
                    >
                      {showPassword ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {mode === "login" && (
                  <div className="flex justify-end px-2">
                    <button
                      type="button"
                      onClick={() => switchMode("reset")}
                      className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 hover:text-[#E60012] transition"
                    >
                      {lang === "zh" ? "忘记密码" : "Esqueci minha senha"}
                    </button>
                  </div>
                )}

                {error && (
                  <p className="text-xs font-medium text-[#E60012] px-2 pt-1">
                    {error}
                  </p>
                )}

                {infoMessage && (
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 px-2 pt-1">
                    {infoMessage}
                  </p>
                )}

                {/* Signature Bento Submit Row */}
                <div className="pt-3 flex items-center justify-between gap-3">
                  <p className="text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400 max-w-[190px]">
                    {mode === "reset"
                      ? lang === "zh"
                        ? "我们将发送安全链接以重置您的密码。"
                        : "Enviaremos um link seguro para redefinir sua senha."
                      : lang === "zh"
                        ? "滞留件、无动静件及JMS精准催办管理。"
                        : "Gestão cirúrgica de Retidos, Sem Movimentação e cobranças JMS."}
                  </p>

                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative inline-flex items-center gap-1 focus:outline-none disabled:opacity-60"
                  >
                    <span className="pill-btn h-11 px-5 bg-[#E60012] group-hover:bg-[#C80010] text-white text-xs font-semibold shadow-crimson-glow">
                      {loading
                        ? lang === "zh"
                          ? "请稍候..."
                          : "Aguarde..."
                        : mode === "login"
                          ? lang === "zh"
                            ? "进入系统"
                            : "Acessar"
                          : mode === "signup"
                            ? lang === "zh"
                              ? "立即注册"
                              : "Cadastrar"
                            : lang === "zh"
                              ? "发送链接"
                              : "Enviar link"}
                    </span>
                    <span className="flex h-11 w-11 -ml-2 items-center justify-center rounded-full bg-[#111217] dark:bg-white text-white dark:text-[#111217] shadow-md group-hover:translate-x-0.5 transition-transform">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-center gap-2 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {mode === "login" ? (
                <>
                  <span>{lang === "zh" ? "首次使用？" : "Primeiro acesso?"}</span>
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="font-bold text-[#E60012] hover:underline"
                  >
                    {lang === "zh" ? "创建企业账号" : "Criar conta corporativa"}
                  </button>
                </>
              ) : (
                <>
                  <span>{lang === "zh" ? "已有账号？" : "Já possui acesso?"}</span>
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-bold text-[#E60012] hover:underline"
                  >
                    {lang === "zh" ? "返回登录" : "Voltar ao login"}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Bottom-left Obsidian Info Card (Animated Three.js Obsidian Silk) */}
          <div className="relative overflow-hidden rounded-[26px] bg-[#0C0D12] text-white p-6 shadow-bento-dark border border-white/[0.08] flex items-end justify-between">
            <CrimsonCardWebGL variant="obsidian" opacityClass="opacity-95" />
            <div className="relative z-10">
              <p className="text-lg font-bold tracking-tight">
                {lang === "zh" ? "滞留与无动静" : "Retidos & Sem Mov"}
              </p>
              <p className="text-xs text-neutral-300/90 mt-0.5">
                {lang === "zh"
                  ? "飞书汇报 • JMS核对"
                  : "Reporte Feishu • Cruzamento JMS"}
              </p>
            </div>
            <span className="relative z-10 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF4D5E]">
              <Sparkles className="h-3.5 w-3.5" />
              {lang === "zh" ? "在线运行" : "Produção"}
            </span>
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Editorial Frosted Crimson Orb Card */}
        <div
          onPointerMove={handleOrbPointerMove}
          onPointerLeave={handleOrbPointerLeave}
          className="md:col-span-6 rounded-[28px] bg-white/90 dark:bg-[#141419]/90 backdrop-blur-xl border border-black/[0.05] dark:border-white/[0.06] shadow-bento dark:shadow-bento-dark relative overflow-hidden min-h-[420px] flex flex-col justify-between p-7 select-none"
        >
          {/* Interactive Crimson Orb behind Frosted Left Strip */}
          <button
            type="button"
            onClick={() => cycleTip(1)}
            onPointerDown={() => setOrbPressed(true)}
            onPointerUp={() => setOrbPressed(false)}
            title="Clique para alternar a dica"
            aria-label={`Dica ${tipIdx + 1} de ${OFFICIAL_JT_TIPS.length}. Clique para avançar.`}
            style={{
              transform: `translate3d(calc(-50% + ${orbOffset.x}px), calc(-50% + ${orbOffset.y}px), 0) scale(${
                orbPressed ? 0.94 : 1.02
              })`,
            }}
            className="cursor-pointer absolute top-1/2 left-[64%] h-56 w-56 rounded-full jt-orb-glow opacity-95 shadow-crimson-glow transition-transform duration-300 ease-out focus:outline-none group"
          >
            <span className="absolute inset-3 rounded-full border border-white/25 group-hover:scale-105 transition-transform duration-500" />
            <span className="sr-only">Alternar dica</span>
          </button>

          {/* Frosted Left Glass Strip */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-4 left-4 w-[60%] rounded-[22px] bg-white/60 dark:bg-[#1A1A22]/70 backdrop-blur-2xl border border-white/60 dark:border-white/10"
          />

          {/* Top Editorial Header: Tips + 小贴士 */}
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="pl-3 pt-1 flex items-baseline gap-2.5">
              <p className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white leading-none">
                Tips
              </p>
              <p className="text-xl sm:text-2xl font-light tracking-wide text-neutral-400 dark:text-neutral-500 leading-none">
                小贴士
              </p>
            </div>
            <div className="text-right text-[11px] font-medium text-neutral-500 dark:text-neutral-400 leading-snug shrink-0">
              <p>{lang === "zh" ? "里约运营中心" : "Operações RJ"}</p>
              <p className="text-[#E60012] font-semibold">
                {lang === "zh" ? "加盟商与网点" : "Franquias & Bases"}
              </p>
            </div>
          </div>

          {/* Center Knowledge Tip & Reminder (from Feishu Docs) */}
          <div className="relative z-10 pl-3 pr-6 my-auto py-5 max-w-[60%]">
            <div className="border-l-2 border-[#E60012] pl-3 transition-all">
              <p className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-[#E60012]">
                {lang === "zh" && activeTip.tagZh ? activeTip.tagZh : activeTip.tag}
              </p>
              <p className="text-xs sm:text-sm font-extrabold text-neutral-900 dark:text-white mt-1.5 leading-snug">
                {lang === "zh" && activeTip.titleZh ? activeTip.titleZh : activeTip.title}
              </p>
            </div>
            <p className="text-[11px] text-neutral-600 dark:text-neutral-300 mt-3 leading-relaxed">
              {lang === "zh" && activeTip.descriptionZh
                ? activeTip.descriptionZh
                : activeTip.description}
            </p>

            {/* Interactive Segmented Progress + Controls */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center gap-1">
                {OFFICIAL_JT_TIPS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Ir para dica ${idx + 1}`}
                    onClick={() => setTipIdx(idx)}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      idx === tipIdx
                        ? "w-7 bg-[#E60012]"
                        : "w-2 bg-neutral-300/80 dark:bg-white/15 hover:bg-[#E60012]/50"
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => cycleTip(-1)}
                  aria-label="Dica anterior"
                  className="pill-btn h-7 w-7 bg-white/80 dark:bg-[#23232D]/80 border border-black/[0.06] dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-[#E60012] hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTipsPaused((p) => !p)}
                  aria-label={tipsPaused ? "Retomar dicas" : "Pausar dicas"}
                  className="pill-btn h-7 w-7 bg-white/80 dark:bg-[#23232D]/80 border border-black/[0.06] dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-[#E60012] hover:text-white"
                >
                  {tipsPaused ? (
                    <Play className="h-3 w-3" />
                  ) : (
                    <Pause className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => cycleTip(1)}
                  aria-label="Próxima dica"
                  className="pill-btn h-7 w-7 bg-white/80 dark:bg-[#23232D]/80 border border-black/[0.06] dark:border-white/10 text-neutral-700 dark:text-neutral-200 hover:bg-[#E60012] hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500 ml-1">
                  {lang === "zh" ? "点击球体" : "Toque na esfera"}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Brand + Pill */}
          <div className="relative z-10 flex items-center justify-between pt-4">
            <div className="pl-3">
              <JTLogo variant="auto" className="h-5 w-[90px]" />
            </div>
            <button
              type="button"
              onClick={() => cycleTip(1)}
              className="inline-flex items-center gap-1 group"
            >
              <span className="rounded-full bg-[#111217] dark:bg-white text-white dark:text-[#111217] px-3.5 py-1.5 text-[11px] font-semibold">
                {String(tipIdx + 1).padStart(2, "0")}/
                {String(OFFICIAL_JT_TIPS.length).padStart(2, "0")}
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E60012] text-white group-hover:scale-105 transition-transform">
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
