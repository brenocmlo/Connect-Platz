"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lock,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { getCapturedUtmData, initUtmCapture } from "@/lib/tracking/utmCapture";

export interface PropertyCaptureFormCardProps {
  propertyId: string;
  propertyNome: string;
  propertyCidade?: string | null;
  propertySlug: string;
}

export function PropertyCaptureFormCard({
  propertyId,
  propertyNome,
  propertyCidade,
}: PropertyCaptureFormCardProps) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    corretor: string;
    phone: string;
  } | null>(null);

  useEffect(() => {
    initUtmCapture();

    if (typeof window !== "undefined") {
      try {
        if ((window as any).fbq) {
          (window as any).fbq("track", "ViewContent", {
            content_name: propertyNome,
            content_ids: [propertyId],
            content_type: "product",
          });
        }
      } catch {}
    }
  }, [propertyId, propertyNome]);

  const defaultMessage = `Olá! Vi o anúncio do empreendimento "${propertyNome}"${
    propertyCidade ? ` (${propertyCidade})` : ""
  } e gostaria de receber a tabela de valores e disponibilidade.`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = nome.trim();
    const cleanDigits = telefone.replace(/\D/g, "");
    if (cleanName.length < 2 || cleanDigits.length < 8) {
      setError("Informe seu nome e WhatsApp com DDD para continuar.");
      return;
    }

    setLoading(true);
    setError(null);

    const utmData = getCapturedUtmData();
    const eventId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `lead_${Date.now()}`;

    try {
      if (typeof window !== "undefined" && (window as any).fbq) {
        (window as any).fbq(
          "track",
          "Lead",
          {
            content_name: propertyNome,
            content_ids: [propertyId],
            content_category: "Imóvel",
          },
          { eventID: eventId }
        );
      }
      if (typeof window !== "undefined" && (window as any).gtag) {
        (window as any).gtag("event", "generate_lead", {
          event_label: propertyNome,
          value: 1,
        });
      }
    } catch {}

    try {
      const res = await fetch("/api/leads/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...utmData,
          nome: cleanName,
          telefone: telefone.trim(),
          email: email.trim(),
          propertyId,
          propertyNome,
          mensagem: defaultMessage,
          eventId,
          utmSource: utmData.utmSource || "captura_imovel",
          utmMedium: utmData.utmMedium || "formulario_direto",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Não foi possível enviar seus dados.");
      }

      setSubmitted({
        corretor: data.assignedCorretor || "Corretor Especialista",
        phone: String(data.assignedCorretorPhone || "85999990001"),
      });
    } catch (err: any) {
      setError(err?.message || "Falha de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const whatsappHref = submitted
    ? `https://wa.me/55${submitted.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
        `${defaultMessage}\n\n(Nome: ${nome.trim()} • WhatsApp: ${telefone.trim()})`
      )}`
    : "#";

  return (
    <div className="rounded-2xl bg-card border border-border shadow-xl overflow-hidden animate-fade-in-up">
      <div className="h-1.5 w-full bg-gradient-to-r from-connect-blue via-connect-blue to-platz-gold" />

      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-connect-blue mb-1">
          <Sparkles className="w-3.5 h-3.5 text-platz-gold" />
          <span>Atendimento Exclusivo</span>
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-foreground leading-snug">
          Receba valores, plantas e condições
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          Preencha em segundos para liberar as informações de{" "}
          <strong className="text-foreground">{propertyNome}</strong> com nosso especialista.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {submitted ? (
          <div
            role="status"
            className="mt-5 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-3.5 animate-fadeIn"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="text-xs">
                <strong className="block text-sm text-foreground">
                  Cadastro recebido com sucesso!
                </strong>
                <span className="text-muted-foreground leading-relaxed block mt-0.5">
                  O especialista <strong className="text-foreground">{submitted.corretor}</strong> já
                  recebeu seu interesse neste empreendimento.
                </span>
              </div>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all hover:scale-[1.02]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chamar {submitted.corretor} no WhatsApp</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="capture-nome"
                className="block text-xs font-semibold text-foreground mb-1"
              >
                Seu nome completo *
              </label>
              <input
                id="capture-nome"
                type="text"
                name="name"
                autoComplete="name"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Mariana Costa"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-connect-blue focus:outline-none focus:ring-2 focus:ring-connect-blue/30 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="capture-telefone"
                className="block text-xs font-semibold text-foreground mb-1"
              >
                Seu WhatsApp com DDD *
              </label>
              <input
                id="capture-telefone"
                type="tel"
                name="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="(85) 99999-9999"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-connect-blue focus:outline-none focus:ring-2 focus:ring-connect-blue/30 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="capture-email"
                className="block text-xs font-semibold text-foreground mb-1"
              >
                E-mail <span className="text-muted-foreground font-normal">(opcional)</span>
              </label>
              <input
                id="capture-email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="h-11 w-full rounded-lg border border-border bg-background px-3.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-connect-blue focus:outline-none focus:ring-2 focus:ring-connect-blue/30 transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-lg bg-connect-blue hover:bg-[#0D478F] text-white font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-connect-blue/25 transition-all hover:scale-[1.02] active:scale-[0.99] disabled:opacity-60 cursor-pointer mt-1"
            >
              {loading ? (
                <span>Direcionando atendimento...</span>
              ) : (
                <>
                  <span>Quero Receber as Informações</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground pt-1 text-center">
              <Lock className="w-3 h-3 text-connect-blue shrink-0" />
              <span>Seus dados estão protegidos • Atendimento oficial Connect Platz</span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
