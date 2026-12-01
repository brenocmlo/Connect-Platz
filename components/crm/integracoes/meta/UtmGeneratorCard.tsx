"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Link2, Copy, Check, Building2, CheckCircle2, Sparkles } from "lucide-react";
import { sanitizeCampaignSlug } from "@/lib/tracking/captureLinks";
import { copyText } from "@/components/crm/properties/propertyFicha";

interface PropertyOption {
  id: string;
  nome: string;
  slug: string;
  bairro?: string | null;
  cidade?: string | null;
  modalidade?: string;
}

export function UtmGeneratorCard() {
  const defaultBaseUrl =
    typeof window !== "undefined" ? window.location.origin : "https://connectplatz.com.br";

  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [loadingProps, setLoadingProps] = useState(false);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [destinationMode, setDestinationMode] = useState<"captura" | "imovel">("captura");

  const [baseUrl, setBaseUrl] = useState(defaultBaseUrl);
  const [utmSource, setUtmSource] = useState("instagram");
  const [utmMedium, setUtmMedium] = useState("impulsionar");
  const [utmCampaign, setUtmCampaign] = useState("lancamento_alto_padrao_2026");
  const [utmContent, setUtmContent] = useState("video_reels_01");
  const [utmTerm, setUtmTerm] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingProps(true);
    fetch("/api/properties", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.properties)) {
          setProperties(
            data.properties.map((p: any) => ({
              id: p.id,
              nome: p.nome,
              slug: p.slug,
              bairro: p.bairro,
              cidade: p.cidade,
              modalidade: p.modalidade,
            }))
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProps(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) || null,
    [properties, selectedPropertyId]
  );

  const buildPropBaseUrl = (prop: PropertyOption, mode: "captura" | "imovel") => {
    const prefix = mode === "captura" ? "captura" : "imoveis";
    return prop.slug ? `${defaultBaseUrl}/${prefix}/${encodeURIComponent(prop.slug)}` : defaultBaseUrl;
  };

  const handleSelectProperty = (propId: string) => {
    setSelectedPropertyId(propId);
    const prop = properties.find((p) => p.id === propId);
    if (prop) {
      setBaseUrl(buildPropBaseUrl(prop, destinationMode));
      setUtmCampaign(`imovel_${sanitizeCampaignSlug(prop.slug || prop.nome)}`);
    } else {
      setBaseUrl(defaultBaseUrl);
    }
  };

  const handleChangeDestinationMode = (mode: "captura" | "imovel") => {
    setDestinationMode(mode);
    if (selectedProperty) {
      setBaseUrl(buildPropBaseUrl(selectedProperty, mode));
    }
  };

  const handleApplyInstagramBoostPreset = () => {
    setDestinationMode("captura");
    setUtmSource("instagram");
    setUtmMedium("impulsionar");
    if (!utmContent.trim()) setUtmContent("video_reels_01");
    if (selectedProperty) {
      setBaseUrl(buildPropBaseUrl(selectedProperty, "captura"));
      setUtmCampaign(`imovel_${sanitizeCampaignSlug(selectedProperty.slug || selectedProperty.nome)}`);
    }
  };

  const finalUrl = useMemo(() => {
    try {
      const cleanBase = baseUrl.trim() || "https://connectplatz.com.br";
      const url = new URL(cleanBase.startsWith("http") ? cleanBase : `https://${cleanBase}`);

      if (selectedProperty) {
        url.searchParams.set("propertyId", selectedProperty.id);
      }
      if (utmSource.trim()) url.searchParams.set("utm_source", utmSource.trim().toLowerCase());
      if (utmMedium.trim()) url.searchParams.set("utm_medium", utmMedium.trim().toLowerCase());
      if (utmCampaign.trim()) url.searchParams.set("utm_campaign", utmCampaign.trim().toLowerCase());
      if (utmContent.trim()) url.searchParams.set("utm_content", utmContent.trim());
      if (utmTerm.trim()) url.searchParams.set("utm_term", utmTerm.trim());

      return url.toString();
    } catch {
      return baseUrl;
    }
  }, [baseUrl, selectedProperty, utmSource, utmMedium, utmCampaign, utmContent, utmTerm]);

  const handleCopy = async () => {
    const ok = await copyText(finalUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isAluguelModality =
    selectedProperty?.modalidade === "VERANEIO_TEMPORADA" ||
    selectedProperty?.modalidade === "LOCACAO_ANUAL";

  return (
    <div className="p-5 rounded-2xl bg-card border border-border shadow-xs hover:border-connect-blue/40 transition-colors animate-fade-in-up space-y-4">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 rounded-lg bg-connect-blue/10 text-connect-blue">
              <Link2 className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Rastreamento & Impulsionar
            </span>
          </div>
          <h3 className="text-base font-bold text-foreground tracking-tight">
            Gerador de Link por Empreendimento & Vídeo
          </h3>
        </div>

        <button
          type="button"
          onClick={handleApplyInstagramBoostPreset}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-connect-blue/10 hover:bg-connect-blue/20 text-connect-blue border border-connect-blue/25 transition-all"
          title="Preencher padrões ideais para o botão Impulsionar do Instagram"
        >
          <Sparkles className="w-3.5 h-3.5 text-platz-gold" />
          <span>Preset Impulsionar IG</span>
        </button>
      </div>

      <p className="text-xs text-muted-foreground -mt-2">
        Escolha o empreendimento do vídeo para gerar o link do formulário direto (ideal para o{" "}
        <strong>Impulsionar do Instagram</strong>) já integrado à roleta e ao Meta Pixel/CAPI.
      </p>

      <div className="space-y-3">
        {/* Seletor de Imóvel Cadastrado na Base */}
        <div>
          <label
            htmlFor="utm-property-select"
            className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 mb-1"
          >
            <Building2 className="w-3.5 h-3.5 text-connect-blue" />
            Empreendimento / Imóvel do Vídeo
          </label>
          <select
            id="utm-property-select"
            value={selectedPropertyId}
            onChange={(e) => handleSelectProperty(e.target.value)}
            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-connect-blue transition-all"
          >
            <option value="">
              {loadingProps
                ? "Carregando imóveis cadastrados..."
                : "🌐 Catálogo Geral (Vitrine Principal / URL Livre)"}
            </option>
            {properties.map((p) => {
              const local = [p.bairro, p.cidade].filter(Boolean).join(", ");
              const modLabel =
                p.modalidade === "VERANEIO_TEMPORADA" || p.modalidade === "LOCACAO_ANUAL"
                  ? "Aluguel/Temporada"
                  : p.modalidade === "REPASSE"
                  ? "Repasse"
                  : "Venda";
              return (
                <option key={p.id} value={p.id}>
                  🏢 {p.nome} {local ? `— ${local}` : ""} ({modLabel})
                </option>
              );
            })}
          </select>

          {selectedProperty && (
            <div className="mt-2 space-y-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-muted border border-border/70 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleChangeDestinationMode("captura")}
                  className={`flex-1 py-1.5 px-2.5 rounded-md font-bold transition-all ${
                    destinationMode === "captura"
                      ? "bg-connect-blue text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  ⚡ Formulário Direto (/captura)
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeDestinationMode("imovel")}
                  className={`flex-1 py-1.5 px-2.5 rounded-md font-bold transition-all ${
                    destinationMode === "imovel"
                      ? "bg-connect-blue text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  📄 Ficha Completa (/imoveis)
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Vinculado a <strong>{selectedProperty.nome}</strong>: ao preencher o formulário, o
                  lead entra na roleta de{" "}
                  <strong>{isAluguelModality ? "Aluguel / Temporada" : "Vendas"}</strong> com origem{" "}
                  <strong>Meta Ads</strong>.
                </span>
              </div>
            </div>
          )}
        </div>

        {/* URL de Destino */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
            URL de Destino
          </label>
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://connectplatz.com.br/captura/meu-empreendimento"
            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-connect-blue transition-all"
          />
        </div>

        {/* Source & Medium */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              UTM_Source (Origem)
            </label>
            <input
              type="text"
              list="utm-source-suggestions"
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
              placeholder="instagram"
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-connect-blue transition-all"
            />
            <datalist id="utm-source-suggestions">
              <option value="instagram" />
              <option value="meta_ads" />
              <option value="facebook" />
              <option value="google_ads" />
              <option value="whatsapp" />
            </datalist>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              UTM_Medium (Mídia / Canal)
            </label>
            <input
              type="text"
              list="utm-medium-suggestions"
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
              placeholder="impulsionar"
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-connect-blue transition-all"
            />
            <datalist id="utm-medium-suggestions">
              <option value="impulsionar" />
              <option value="reels" />
              <option value="stories" />
              <option value="cpc" />
              <option value="feed" />
              <option value="bio" />
            </datalist>
          </div>
        </div>

        {/* Campaign & Content */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              UTM_Campaign (Campanha)
            </label>
            <input
              type="text"
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
              placeholder="Ex: imovel_alphaville"
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-connect-blue transition-all"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              UTM_Content (Identificação do Vídeo / Reels)
            </label>
            <input
              type="text"
              value={utmContent}
              onChange={(e) => setUtmContent(e.target.value)}
              placeholder="Ex: video_reels_decorado"
              className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-connect-blue transition-all"
            />
          </div>
        </div>

        {/* Term */}
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
            UTM_Term (Público - Opcional)
          </label>
          <input
            type="text"
            value={utmTerm}
            onChange={(e) => setUtmTerm(e.target.value)}
            placeholder="Ex: interessados_alto_padrao_fortaleza"
            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-connect-blue transition-all"
          />
        </div>
      </div>

      {/* URL Final Rastreável */}
      <div className="pt-3 border-t border-border/60 space-y-1.5">
        <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
          Link Pronto para Colar no Instagram / Anúncio
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={finalUrl}
            className="w-full bg-muted/60 border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground selection:bg-connect-blue selection:text-white"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-connect-blue hover:bg-[#0D478F] transition-all shrink-0 shadow-xs"
          >
            {copied ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copiado!" : "Copiar Link"}
          </button>
        </div>
      </div>
    </div>
  );
}
