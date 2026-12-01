/**
 * Utilitário determinístico para construção de links públicos / de captura de leads
 * (ex.: botão Impulsionar do Instagram) e atribuição de canal (LeadSource).
 */

export type PublicLeadSourceKey = "META_ADS" | "GOOGLE_ADS" | "CATALOGO_SITE";

export interface CaptureUrlOptions {
  destination?: "captura" | "imovel";
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
}

export function sanitizeCampaignSlug(value: string): string {
  const clean = String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  return clean || "empreendimento";
}

/**
 * Classifica deterministicamente a origem do lead no formulário público
 * a partir de parâmetros UTM e do cookie _fbc (fbclid da Meta).
 */
export function resolvePublicLeadSource(input: {
  utmSource?: string | null;
  utmMedium?: string | null;
  fbc?: string | null;
}): PublicLeadSourceKey {
  const fbc = String(input.fbc || "").trim().toLowerCase();
  if (fbc.startsWith("fb.")) {
    return "META_ADS";
  }

  const combined = `${input.utmSource || ""} ${input.utmMedium || ""}`
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/\b(meta|instagram|facebook|ig|fb|reels|stories|impulsionar)\b/i.test(combined)) {
    return "META_ADS";
  }

  if (/\b(google|gads)\b/i.test(combined)) {
    return "GOOGLE_ADS";
  }

  return "CATALOGO_SITE";
}

function normalizeOrigin(origin: string): string {
  const raw = (origin || "https://connectplatz.com.br").trim().replace(/\/+$/, "");
  if (!raw) return "https://connectplatz.com.br";
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

/**
 * Retorna a URL da ficha pública completa do empreendimento.
 */
export function buildPropertyPublicPageUrl(origin: string, slug?: string | null): string {
  const base = normalizeOrigin(origin);
  const cleanSlug = String(slug || "").trim();
  if (!cleanSlug) return `${base}/#vitrine`;
  return `${base}/imoveis/${encodeURIComponent(cleanSlug)}`;
}

/**
 * Monta o link rastreável pronto para o Impulsionar do Instagram / Meta Ads,
 * apontando por padrão para o formulário direto (/captura/[slug]).
 */
export function buildPropertyCaptureUrl(
  origin: string,
  property: { id: string; slug?: string | null; nome?: string | null },
  options: CaptureUrlOptions = {}
): string {
  const base = normalizeOrigin(origin);
  const destination = options.destination || "captura";
  const cleanSlug = String(property.slug || "").trim();

  const path = cleanSlug
    ? destination === "imovel"
      ? `/imoveis/${encodeURIComponent(cleanSlug)}`
      : `/captura/${encodeURIComponent(cleanSlug)}`
    : "/";

  const url = new URL(path, `${base}/`);
  if (property.id) {
    url.searchParams.set("propertyId", property.id);
  }

  const defaultCampaign = `imovel_${sanitizeCampaignSlug(cleanSlug || property.nome || property.id)}`;
  const utmSource = options.utmSource !== undefined ? options.utmSource.trim().toLowerCase() : "instagram";
  const utmMedium = options.utmMedium !== undefined ? options.utmMedium.trim().toLowerCase() : "impulsionar";
  const utmCampaign = options.utmCampaign !== undefined ? options.utmCampaign.trim().toLowerCase() : defaultCampaign;
  const utmContent = options.utmContent?.trim() || "";
  const utmTerm = options.utmTerm?.trim() || "";

  if (utmSource) url.searchParams.set("utm_source", utmSource);
  if (utmMedium) url.searchParams.set("utm_medium", utmMedium);
  if (utmCampaign) url.searchParams.set("utm_campaign", utmCampaign);
  if (utmContent) url.searchParams.set("utm_content", utmContent);
  if (utmTerm) url.searchParams.set("utm_term", utmTerm);

  return url.toString();
}
