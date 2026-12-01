// Ficha comercial do imóvel: badges sem duplicação, métricas contextuais, texto para WhatsApp e rotas.
import type { PropertyCardData } from "./PropertyProductCard";
import { formatCep, getGoogleMapsNavigationUrl, getWazeNavigationUrl } from "@/lib/services/location";

const brl = (v: number, digits = 0) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(v);

const fmtNum = (v: number, digits = 2) =>
  Number(v).toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function formatPropertyPrice(p: PropertyCardData): string {
  const venda = p.valorVenda != null ? Number(p.valorVenda) : null;
  const diaria = p.valorDiaria != null ? Number(p.valorDiaria) : null;
  const aluguel = p.valorAluguel != null ? Number(p.valorAluguel) : null;
  const repasse = p.valorRepasse != null ? Number(p.valorRepasse) : null;
  if (p.modalidade === "REPASSE" && repasse) return `Repasse ${brl(repasse, 0)}`;
  if (p.modalidade === "LOCACAO_ANUAL" && aluguel) return `${brl(aluguel, 0)}/mês`;
  if ((p.modalidade === "VERANEIO_TEMPORADA" || p.modalidade === "VERANEIO") && diaria) return `${brl(diaria, 2)}/dia`;
  if (venda) return brl(venda);
  if (aluguel) return `${brl(aluguel, 0)}/mês`;
  if (diaria) return `${brl(diaria, 2)}/dia`;
  return "Consulte valores";
}

export function formatPropertyAddress(p: PropertyCardData): string {
  const cep = String(p.cep || "").replace(/\D/g, "");
  const cidadeUf = [p.cidade, p.estado].filter(Boolean).join(" - ");
  return [p.endereco, p.bairro, cidadeUf, cep.length === 8 ? `CEP ${formatCep(cep)}` : ""].filter(Boolean).join(", ");
}

/** Especificações com 0 respeitado (0 suítes é informação válida). */
export function propertySpecs(p: PropertyCardData) {
  const c = p.caracteristicas || {};
  const has = (v: unknown) => v !== null && v !== undefined && v !== "";
  return [
    { key: "area_m2", label: "Área", value: has(c.area_m2) ? `${c.area_m2} m²` : null },
    { key: "quartos", label: "Quartos", value: has(c.quartos) ? `${c.quartos}` : null },
    { key: "suites", label: "Suítes", value: has(c.suites) ? `${c.suites}` : null },
    { key: "vagas", label: "Vagas", value: has(c.vagas) ? `${c.vagas}` : null },
  ].filter((s) => s.value !== null) as { key: string; label: string; value: string }[];
}

/** Link público do imóvel no portal (abre a ficha do imóvel diretamente). */
export function propertyPublicUrl(p: PropertyCardData, origin: string): string | null {
  if (!p.slug || p.exibirNaLandingPage === false) return null;
  return `${origin}/?imovel=${encodeURIComponent(p.slug)}#vitrine`;
}

export function propertyNavigation(p: PropertyCardData) {
  const address = formatPropertyAddress(p);
  const nav = { latitude: p.latitude ?? null, longitude: p.longitude ?? null, address };
  const hasAny = Boolean(address) || (p.latitude != null && p.longitude != null);
  return {
    hasAny,
    wazeUrl: hasAny ? getWazeNavigationUrl(nav) : null,
    googleMapsUrl: hasAny ? getGoogleMapsNavigationUrl(nav) : null,
  };
}

export function getStageBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("lançamento")) return "bg-emerald-600 text-white border-emerald-500/40";
  if (s.includes("obra") || s.includes("construção")) return "bg-amber-600 text-white border-amber-500/40";
  if (s.includes("pronto") || s.includes("morar")) return "bg-sky-600 text-white border-sky-500/40";
  if (s.includes("vendido")) return "bg-orange-600 text-white border-orange-500/40";
  return "bg-connect-blue text-white border-connect-blue/40";
}

export function getModalityBadgeMeta(modalidade?: string | null): { label: string; className: string } {
  if (modalidade === "REPASSE") return { label: "🔄 Repasse", className: "bg-violet-600 text-white" };
  if (modalidade === "LOCACAO_ANUAL") return { label: "🔑 Locação", className: "bg-connect-blue text-white" };
  if (modalidade === "VERANEIO_TEMPORADA" || modalidade === "VERANEIO") {
    return { label: "🏖️ Temporada", className: "bg-amber-500/95 text-white" };
  }
  if (modalidade === "AMBOS") return { label: "Venda & Temporada", className: "bg-indigo-600 text-white" };
  return { label: "Venda", className: "bg-connect-blue text-white" };
}

function sanitizeSaleStage(raw: string | null | undefined, fallback: string): string {
  const clean = (raw || "").trim();
  if (!clean || clean.toLowerCase().includes("temporada")) return fallback;
  return clean;
}

/**
 * Retorna os badges superiores do card/ficha garantindo zero duplicação.
 * - Temporada: pílula única "🏖️ Temporada" (nunca repete "Temporada" + "🏖️ Temporada").
 * - Para Morar (LOCACAO_ANUAL): "Para Morar" + "🔑 Locação".
 * - Venda / Repasse / Ambos: [Estágio da Obra] + [Modalidade].
 */
export function getPropertyBadges(property: PropertyCardData): { label: string; className: string }[] {
  const mod = property.modalidade;
  if (mod === "VERANEIO_TEMPORADA" || mod === "VERANEIO") {
    return [{ label: "🏖️ Temporada", className: "bg-amber-500/95 text-white border border-amber-400/40" }];
  }
  if (mod === "LOCACAO_ANUAL") {
    return [
      { label: "Para Morar", className: "bg-emerald-600 text-white border border-emerald-500/40" },
      { label: "🔑 Locação", className: "bg-connect-blue text-white border border-connect-blue/40" },
    ];
  }
  const defaultStage =
    mod === "REPASSE" || property.tipoCadastro === "AVULSO" ? "Pronto para Morar" : "Lançamento";
  const stage = sanitizeSaleStage(property.estagioObra, defaultStage);
  const modalityBadge = getModalityBadgeMeta(mod);
  return [
    { label: stage, className: `border ${getStageBadgeClass(stage)}` },
    { label: modalityBadge.label, className: modalityBadge.className },
  ];
}

export function getPropertyOriginEyebrow(property: PropertyCardData): string {
  if (property.construtora && property.construtora.trim()) return property.construtora.trim();
  if (
    property.modalidade === "LOCACAO_ANUAL" ||
    property.modalidade === "VERANEIO_TEMPORADA" ||
    property.modalidade === "VERANEIO"
  ) {
    return "Locação Direta";
  }
  return property.tipoCadastro === "AVULSO" ? "Imóvel Exclusivo" : "Empreendimento";
}

export function getPropertyTypeChipLabel(property: PropertyCardData): string {
  if (property.tipoCadastro === "AVULSO") return "Imóvel Avulso";
  if (
    property.modalidade === "LOCACAO_ANUAL" ||
    property.modalidade === "VERANEIO_TEMPORADA" ||
    property.modalidade === "VERANEIO"
  ) {
    return "Condomínio";
  }
  return "Empreendimento";
}

export function formatCardPriceLabel(property: PropertyCardData): string {
  return getCardPriceAndSecondary(property).primaryValue;
}

/** Valor principal e métrica direita contextual (suporta casas isentas de condomínio e temporada). */
export function getCardPriceAndSecondary(property: PropertyCardData): {
  primaryLabel: string;
  primaryValue: string;
  secondaryLabel: string;
  secondaryValue: string;
} {
  const isEmpreendimento = property.tipoCadastro !== "AVULSO";
  const mod = property.modalidade;
  const venda = Number(property.valorVenda) || 0;
  const diaria = Number(property.valorDiaria) || 0;
  const limpeza = Number(property.taxaLimpeza) || 0;
  const aluguel = Number(property.valorAluguel) || 0;
  const cond = Number(property.valorCondominio) || 0;
  const iptu = Number(property.valorIptu) || 0;
  const repasse = Number(property.valorRepasse) || 0;
  const saldo = Number(property.saldoDevedor) || 0;

  if (mod === "VERANEIO_TEMPORADA" || mod === "VERANEIO") {
    return {
      primaryLabel: "Diária",
      primaryValue: diaria > 0 ? `R$ ${fmtNum(diaria)} / diária` : "A consultar",
      secondaryLabel: "Taxa de Limpeza",
      secondaryValue: limpeza > 0 ? `R$ ${fmtNum(limpeza)} / estadia` : "Isenta / Inclusa",
    };
  }

  if (mod === "LOCACAO_ANUAL") {
    let secondaryLabel = "Condomínio";
    let secondaryValue = "Isento / Não há";
    if (cond > 0 && iptu > 0) {
      secondaryLabel = "Cond. + IPTU";
      secondaryValue = `+ R$ ${fmtNum(cond + iptu)}/mês`;
    } else if (cond > 0) {
      secondaryLabel = "Condomínio";
      secondaryValue = `R$ ${fmtNum(cond)}/mês`;
    } else if (iptu > 0) {
      secondaryLabel = "IPTU";
      secondaryValue = `R$ ${fmtNum(iptu)}`;
    }
    return {
      primaryLabel: "Aluguel",
      primaryValue: aluguel > 0 ? `R$ ${fmtNum(aluguel)} / mês` : "A consultar",
      secondaryLabel,
      secondaryValue,
    };
  }

  if (mod === "REPASSE") {
    return {
      primaryLabel: "Repasse / Ágio",
      primaryValue: repasse > 0 ? `R$ ${fmtNum(repasse)}` : "A consultar",
      secondaryLabel: "Saldo Devedor",
      secondaryValue: saldo > 0 ? `R$ ${fmtNum(saldo)}` : "Sob consulta",
    };
  }

  if (mod === "AMBOS") {
    const prefix = isEmpreendimento ? "A partir de " : "";
    return {
      primaryLabel: "Venda",
      primaryValue: venda > 0 ? `${prefix}R$ ${fmtNum(venda)}` : "A consultar",
      secondaryLabel: "Temporada",
      secondaryValue: diaria > 0 ? `R$ ${fmtNum(diaria)} / diária` : "Sob consulta",
    };
  }

  const prefix = isEmpreendimento ? "A partir de " : "";
  return {
    primaryLabel: "Valor",
    primaryValue: venda > 0 ? `${prefix}R$ ${fmtNum(venda)}` : "A consultar",
    secondaryLabel: "Renda Ideal",
    secondaryValue: venda > 0 ? `R$ ${fmtNum(Math.round(venda * 0.01))}/mês` : "Sob consulta",
  };
}

export function buildFichaText(p: PropertyCardData, origin: string): string {
  const specs = propertySpecs(p).map((s) => `${s.value} ${s.key === "area_m2" ? "" : s.label.toLowerCase()}`.trim());
  const address = formatPropertyAddress(p);
  const link = propertyPublicUrl(p, origin);
  const { googleMapsUrl } = propertyNavigation(p);
  const isTemporada = p.modalidade === "VERANEIO_TEMPORADA" || p.modalidade === "VERANEIO";
  const isLocacao = p.modalidade === "LOCACAO_ANUAL";
  const status = getPropertyBadges(p)
    .map((b) => b.label.replace(/^[^a-zA-Z0-9À-ÿ]+\s*/, "").trim())
    .filter(Boolean)
    .join(" · ");

  const encargosParts = [
    Number(p.valorCondominio) > 0 ? `Condomínio ${brl(Number(p.valorCondominio))}` : null,
    Number(p.valorIptu) > 0 ? `IPTU ${brl(Number(p.valorIptu))}` : null,
  ].filter(Boolean);

  return [
    `🏢 *${p.nome}*`,
    p.construtora ? `Construtora: ${p.construtora}` : null,
    status ? `Status: ${status}` : null,
    `💰 Valor: ${formatPropertyPrice(p)}`,
    isTemporada && Number(p.taxaLimpeza) > 0 ? `🧹 Taxa de Limpeza: ${brl(Number(p.taxaLimpeza))} (única por estadia)` : null,
    isLocacao && encargosParts.length > 0 ? `📋 Encargos: ${encargosParts.join(" · ")}` : null,
    specs.length ? `📐 ${specs.join(" · ")}` : null,
    address ? `📍 ${address}` : null,
    p.diferenciais?.length ? `✨ Diferenciais: ${p.diferenciais.join(", ")}` : null,
    link ? `🔗 Ficha completa: ${link}` : null,
    googleMapsUrl ? `🗺️ Como chegar: ${googleMapsUrl}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Copia texto com fallback para navegadores sem Clipboard API (HTTP/local). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }
}
