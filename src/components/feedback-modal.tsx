"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, MessageSquarePlus, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AuthUser } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import { PillDropdown } from "@/components/pill-dropdown";

export interface FeedbackItem {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  category: string;
  message: string;
  status: "aberto" | "em_analise" | "concluido";
  admin_reply: string | null;
  replied_at: string | null;
  created_at: string;
}

const ADMIN_EMAILS = ["anderson.chiesa@jtexpress.com.br"];
const LOCAL_KEY = "jt_hub_feedbacks_fallback";

interface FeedbackModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser;
  onNotify: (msg: string) => void;
}

export function FeedbackModal({
  open,
  onClose,
  user,
  onNotify,
}: FeedbackModalProps) {
  const { lang } = useLanguage();
  const isZh = lang === "zh";
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("Melhoria");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<
    Record<string, "aberto" | "em_analise" | "concluido">
  >({});

  const isAdmin = ADMIN_EMAILS.includes(user.email.toLowerCase());

  const loadFeedbacks = async () => {
    setLoading(true);
    const supabase = createClient();
    if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
      const { data, error } = await supabase
        .from("feedbacks")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);

      if (!error && data) {
        setItems(data as FeedbackItem[]);
        setLoading(false);
        return;
      }
    }

    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignore
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      loadFeedbacks();
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = message.trim();
    if (!cleaned) return;
    setSubmitting(true);

    const supabase = createClient();
    if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
      const { error } = await supabase.from("feedbacks").insert({
        user_id: user.id,
        user_name: user.displayName,
        user_email: user.email,
        category,
        message: cleaned,
        status: "aberto",
      });
      if (!error) {
        setMessage("");
        onNotify("Feedback enviado com sucesso!");
        await loadFeedbacks();
        setSubmitting(false);
        return;
      }
    }

    // Fallback local storage
    const newItem: FeedbackItem = {
      id: `fb-${Date.now()}`,
      user_id: user.id,
      user_name: user.displayName,
      user_email: user.email,
      category,
      message: cleaned,
      status: "aberto",
      admin_reply: null,
      replied_at: null,
      created_at: new Date().toISOString(),
    };
    const next = [newItem, ...items];
    setItems(next);
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setMessage("");
    onNotify("Feedback registrado!");
    setSubmitting(false);
  };

  const handleAdminReply = async (item: FeedbackItem) => {
    const replyText = (replyDrafts[item.id] ?? item.admin_reply ?? "").trim();
    const nextStatus = statusDrafts[item.id] ?? item.status;
    if (!replyText) return;

    const supabase = createClient();
    if (supabase && process.env.NEXT_PUBLIC_DEMO_MODE !== "true") {
      const { error } = await supabase
        .from("feedbacks")
        .update({
          admin_reply: replyText,
          status: nextStatus,
          replied_at: new Date().toISOString(),
        })
        .eq("id", item.id);

      if (!error) {
        onNotify(`Resposta enviada para ${item.user_name}!`);
        await loadFeedbacks();
        return;
      }
    }

    const next = items.map((f) =>
      f.id === item.id
        ? {
            ...f,
            admin_reply: replyText,
            status: nextStatus,
            replied_at: new Date().toISOString(),
          }
        : f
    );
    setItems(next);
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onNotify(`Resposta salva para ${item.user_name}!`);
  };

  const categoryLabel = (cat: string) => {
    if (!isZh) return cat;
    if (cat === "Melhoria") return "改进建议";
    if (cat === "Oportunidade") return "业务机会";
    if (cat === "Ajuste / Bug") return "问题修复";
    return cat;
  };

  const statusBadge = (status: FeedbackItem["status"]) => {
    if (status === "concluido") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 text-[10px] font-bold">
          <CheckCircle2 className="h-3 w-3" />
          {isZh ? "已完成" : "Concluído"}
        </span>
      );
    }
    if (status === "em_analise") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-2.5 py-0.5 text-[10px] font-bold">
          <Clock className="h-3 w-3" />
          {isZh ? "评估中" : "Em análise"}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E60012]/10 text-[#E60012] px-2.5 py-0.5 text-[10px] font-bold">
        {isZh ? "待处理" : "Aberto"}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[88vh] rounded-[28px] bg-white dark:bg-[#121218] border border-black/10 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl jt-crimson-gradient text-white shadow-crimson-glow">
              <MessageSquarePlus className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-base font-extrabold">
                {isZh ? "意见反馈与改进建议" : "Feedback & Oportunidades de Melhoria"}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {isZh
                  ? "提交优化建议、业务机会或查看管理层回复"
                  : "Envie sugestões, melhorias ou acompanhe as respostas da gestão"}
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
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* New Feedback Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-neutral-50 dark:bg-[#191922] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold">
                {isZh ? "新建反馈" : "Nova solicitação"}
              </span>
              <div className="flex items-center gap-1.5">
                {["Melhoria", "Oportunidade", "Ajuste / Bug"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                      category === cat
                        ? "bg-[#E60012] text-white"
                        : "bg-white dark:bg-[#23232E] text-neutral-500 dark:text-neutral-300"
                    }`}
                  >
                    {categoryLabel(cat)}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isZh
                  ? "请描述您对系统的建议、优化机会或问题..."
                  : "Descreva sua ideia, oportunidade ou melhoria para o sistema..."
              }
              className="w-full rounded-xl bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#E60012]/30"
            />

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !message.trim()}
                className="pill-btn h-9 px-4 bg-[#E60012] hover:bg-[#C80010] text-white text-xs font-bold shadow-crimson-glow disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting
                  ? isZh
                    ? "提交中..."
                    : "Enviando..."
                  : isZh
                    ? "提交反馈"
                    : "Enviar Feedback"}
              </button>
            </div>
          </form>

          {/* List of Feedbacks */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              {isZh ? `反馈记录 (${items.length})` : `Registros (${items.length})`}
            </h4>

            {loading ? (
              <p className="text-xs text-neutral-400 text-center py-6">
                {isZh ? "正在加载反馈..." : "Carregando feedbacks..."}
              </p>
            ) : items.length === 0 ? (
              <p className="text-xs text-neutral-400 text-center py-6">
                {isZh
                  ? "暂无反馈记录，欢迎成为第一个提出改进建议的人！"
                  : "Nenhum feedback enviado ainda. Seja o primeiro a sugerir uma melhoria!"}
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-neutral-50 dark:bg-[#191922] border border-black/[0.06] dark:border-white/[0.08] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold">
                        {item.user_name}
                      </span>
                      <span className="text-[10px] font-mono uppercase text-neutral-400">
                        • {categoryLabel(item.category)}
                      </span>
                    </div>
                    {statusBadge(item.status)}
                  </div>

                  <p className="text-xs text-neutral-700 dark:text-neutral-200 leading-relaxed">
                    {item.message}
                  </p>

                  {item.admin_reply && (
                    <div className="rounded-xl bg-white dark:bg-[#121218] border-l-2 border-[#E60012] p-3">
                      <p className="text-[10px] font-mono uppercase text-[#E60012] font-bold">
                        {isZh ? "管理层回复" : "Resposta da Gestão"}
                      </p>
                      <p className="text-xs text-neutral-700 dark:text-neutral-200 mt-1">
                        {item.admin_reply}
                      </p>
                    </div>
                  )}

                  {/* Admin Reply Controls (visible for Anderson) */}
                  {isAdmin && (
                    <div className="pt-2 border-t border-black/[0.05] dark:border-white/[0.06] flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={replyDrafts[item.id] ?? item.admin_reply ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          isZh
                            ? "回复提交人..."
                            : "Responder ao solicitante..."
                        }
                        className="flex-1 min-w-[180px] h-8 rounded-full bg-white dark:bg-[#121218] border border-black/[0.08] dark:border-white/10 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-[#E60012]"
                      />
                      <PillDropdown<FeedbackItem["status"]>
                        value={statusDrafts[item.id] ?? item.status}
                        align="right"
                        onChange={(val) =>
                          setStatusDrafts((prev) => ({
                            ...prev,
                            [item.id]: val,
                          }))
                        }
                        options={[
                          { value: "aberto", label: isZh ? "待处理" : "Aberto" },
                          {
                            value: "em_analise",
                            label: isZh ? "评估中" : "Em análise",
                          },
                          {
                            value: "concluido",
                            label: isZh ? "已完成" : "Concluído",
                          },
                        ]}
                      />
                      <button
                        type="button"
                        onClick={() => handleAdminReply(item)}
                        className="pill-btn h-8 px-3 bg-[#111217] dark:bg-white text-white dark:text-[#111217] text-[11px] font-bold"
                      >
                        {isZh ? "回复" : "Responder"}
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
