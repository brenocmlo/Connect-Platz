"use client";

import React, { useState } from "react";
import {
  X,
  Globe,
  Share2,
  Check,
  ExternalLink,
  MessageSquare,
  Sparkles,
  Info,
  Copy,
} from "lucide-react";
import {
  buildPropertyCaptureUrl,
  buildPropertyPublicPageUrl,
} from "@/lib/tracking/captureLinks";
import { copyText } from "./propertyFicha";

interface PublishLandingModalProps {
  isOpen: boolean;
  onClose: () => void;
  property: {
    id: string;
    nome: string;
    slug?: string;
    bairro?: string | null;
    cidade?: string | null;
    valorVenda?: number | null;
    exibirNaLandingPage?: boolean;
    fotos?: string[];
  } | null;
  onToggleLandingPage: (id: string, current: boolean) => Promise<void>;
}

export function PublishLandingModal({
  isOpen,
  onClose,
  property,
  onToggleLandingPage,
}: PublishLandingModalProps) {
  const [copiedBoost, setCopiedBoost] = useState(false);
  const [copiedPublic, setCopiedPublic] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");

  if (!isOpen || !property) return null;

  const isNaLanding = property.exibirNaLandingPage !== false;
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://connectplatz.com.br";

  const boostUrl = buildPropertyCaptureUrl(origin, {
    id: property.id,
    slug: property.slug,
    nome: property.nome,
  });
  const publicUrl = buildPropertyPublicPageUrl(origin, property.slug);
  const shareUrl = isNaLanding ? publicUrl : boostUrl;

  const handleToggle = async () => {
    try {
      setIsUpdating(true);
      await onToggleLandingPage(property.id, isNaLanding);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCopyBoost = async () => {
    if (await copyText(boostUrl)) {
      setCopiedBoost(true);
      setTimeout(() => setCopiedBoost(false), 2000);
    }
  };

  const handleCopyPublic = async () => {
    if (await copyText(publicUrl)) {
      setCopiedPublic(true);
      setTimeout(() => setCopiedPublic(false), 2000);
    }
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    const local = [property.bairro, property.cidade].filter(Boolean).join(", ");
    const text = encodeURIComponent(
      `Olá! Confira este imóvel exclusivo na Connect Platz: "${property.nome}"${
        local ? ` em ${local}` : ""
      }.\nVeja mais em: ${shareUrl}`
    );
    const targetUrl = cleanPhone
      ? `https://wa.me/55${cleanPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(targetUrl, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-scaleIn max-h-[92dvh] flex flex-col">
        {/* Header do Modal */}
        <div className="p-5 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-connect-blue/10 flex items-center justify-center text-connect-blue">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Links & Publicação do Empreendimento
              </h2>
              <p className="text-xs text-muted-foreground truncate max-w-[280px]">
                {property.nome}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-muted text-muted-foreground flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo do Modal */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Destaque: Link para Impulsionar no Instagram (Formulário Direto) */}
          <div className="rounded-xl border border-connect-blue/30 bg-connect-blue/5 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-platz-gold" />
                <span>Link para Impulsionar no Instagram (Formulário Direto)</span>
              </label>
              {property.slug && (
                <a
                  href={`/captura/${encodeURIComponent(property.slug)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-connect-blue hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <span>Abrir</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Cole esta URL no botão <strong>Impulsionar</strong> do vídeo/Reels. Abre direto o
              formulário deste empreendimento e envia o lead como <strong>Meta Ads</strong> para a roleta.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={boostUrl}
                className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-[11px] font-mono text-foreground select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyBoost}
                className="bg-connect-blue hover:bg-[#0D478F] text-white px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 shadow-sm"
              >
                {copiedBoost ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Card de Status na Vitrine Pública */}
          <div className="bg-muted/40 border border-border rounded-xl p-4 flex items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isNaLanding ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"
                  }`}
                />
                <span className="text-xs font-bold text-foreground">
                  Vitrine: {isNaLanding ? "Visível no Site Oficial" : "Oculto na Vitrine"}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {isNaLanding
                  ? "Publicado na vitrine geral e com ficha completa ativa."
                  : "Oculto da vitrine geral (o link de Impulsionar acima continua funcionando normalmente)."}
              </p>
            </div>

            <button
              type="button"
              onClick={handleToggle}
              disabled={isUpdating}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-sm shrink-0 ${
                isNaLanding
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-connect-blue hover:bg-[#0D478F] text-white"
              }`}
            >
              {isUpdating
                ? "Atualizando..."
                : isNaLanding
                ? "Ocultar"
                : "Ativar na Vitrine"}
            </button>
          </div>

          {/* Link da Ficha Completa */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-foreground">
                Link Público da Ficha Completa
              </label>
              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-connect-blue font-bold flex items-center gap-1 hover:underline"
              >
                <span>Ver Ficha</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={publicUrl}
                className="flex-1 bg-muted/60 border border-border rounded-lg px-3 py-2 text-[11px] font-mono text-muted-foreground select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyPublic}
                className="bg-card border border-border hover:bg-muted text-foreground p-2 rounded-lg text-xs font-bold transition-colors"
                title="Copiar link da ficha completa"
              >
                {copiedPublic ? (
                  <Check className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Share2 className="w-4 h-4 text-muted-foreground" />
                )}
              </button>
            </div>
          </div>

          {/* Seção WhatsApp Direct wa.me */}
          <div className="space-y-2 pt-2 border-t border-border">
            <label className="text-xs font-bold text-foreground block">
              Enviar Ficha para Cliente via WhatsApp
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="(DDD) 99999-9999 (opcional)"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:ring-2 focus:ring-connect-blue focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition-all hover:scale-105 shrink-0"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Enviar wa.me</span>
              </button>
            </div>
          </div>

          {/* Callout de Ajuda */}
          <div className="bg-connect-blue/5 border border-connect-blue/20 rounded-xl p-3 flex items-start gap-2.5 text-[11px] text-muted-foreground">
            <Info className="w-4 h-4 text-connect-blue shrink-0 mt-0.5" />
            <p>
              Para diferenciar mais de um vídeo do mesmo empreendimento, personalize o campo{" "}
              <strong>UTM_Content</strong> em <em>Integrações → Meta Pixel &amp; CAPI</em>.
            </p>
          </div>
        </div>

        {/* Rodapé Fixo */}
        <div className="p-4 bg-muted/20 border-t border-border flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-bold text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
