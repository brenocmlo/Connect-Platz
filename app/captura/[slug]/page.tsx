import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Bath,
  BedDouble,
  Building2,
  Car,
  Check,
  ExternalLink,
  MapPin,
  Maximize,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { getBaseUrl, SITE_CONFIG } from "@/lib/seo/siteConfig";
import {
  getCardPriceAndSecondary,
  getPropertyBadges,
  getPropertyOriginEyebrow,
  propertySpecs,
} from "@/components/crm/properties/propertyFicha";
import type { PropertyCardData } from "@/components/crm/properties/PropertyProductCard";
import { PropertyCaptureFormCard } from "@/components/portal/PropertyCaptureFormCard";

export const revalidate = 60;

interface CapturePageProps {
  params: { slug: string };
}

async function getActivePropertyBySlug(rawSlug: string) {
  let cleanSlug = rawSlug;
  try {
    cleanSlug = decodeURIComponent(rawSlug);
  } catch {}
  return prisma.property.findFirst({
    where: {
      slug: cleanSlug.trim(),
      isActive: true,
    },
  });
}

function toCardData(property: NonNullable<Awaited<ReturnType<typeof getActivePropertyBySlug>>>): PropertyCardData {
  return {
    id: property.id,
    nome: property.nome,
    slug: property.slug,
    tipoCadastro: property.tipoCadastro,
    modalidade: property.modalidade,
    estagioObra: property.estagioObra,
    valorVenda: property.valorVenda != null ? Number(property.valorVenda) : null,
    valorDiaria: property.valorDiaria != null ? Number(property.valorDiaria) : null,
    taxaLimpeza: property.taxaLimpeza != null ? Number(property.taxaLimpeza) : null,
    valorAluguel: property.valorAluguel != null ? Number(property.valorAluguel) : null,
    valorCondominio: property.valorCondominio != null ? Number(property.valorCondominio) : null,
    valorIptu: property.valorIptu != null ? Number(property.valorIptu) : null,
    valorRepasse: property.valorRepasse != null ? Number(property.valorRepasse) : null,
    saldoDevedor: property.saldoDevedor != null ? Number(property.saldoDevedor) : null,
    endereco: property.endereco,
    bairro: property.bairro,
    cidade: property.cidade,
    estado: property.estado,
    descricao: property.descricao,
    fotos: property.fotos,
    caracteristicas: (property.caracteristicas as any) || {},
    diferenciais: property.diferenciais,
    exibirNaLandingPage: property.exibirNaLandingPage,
    construtora: property.construtora,
  };
}

export async function generateMetadata({ params }: CapturePageProps): Promise<Metadata> {
  const property = await getActivePropertyBySlug(params.slug);
  if (!property) {
    return {
      title: "Empreendimento não encontrado",
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = getBaseUrl();
  const cardData = toCardData(property);
  const pricing = getCardPriceAndSecondary(cardData);
  const local = [property.bairro, property.cidade].filter(Boolean).join(", ");
  const title = `${property.nome}${local ? ` em ${local}` : ""} — Solicitar Tabela`;
  const description = `Receba tabela, plantas e disponibilidade de ${property.nome}${
    local ? ` (${local})` : ""
  }. ${pricing.primaryLabel}: ${pricing.primaryValue}.`;
  const fotoCapa = property.fotos?.[0] || `${baseUrl}/icons/icon-512x512.png`;
  const captureUrl = `${baseUrl}/captura/${encodeURIComponent(property.slug)}`;

  return {
    title,
    description,
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      url: captureUrl,
      title,
      description,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: fotoCapa,
          width: 1200,
          height: 630,
          alt: property.nome,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [fotoCapa],
    },
  };
}

const SPEC_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  area_m2: Maximize,
  quartos: BedDouble,
  suites: Bath,
  vagas: Car,
};

export default async function PropertyCapturePage({ params }: CapturePageProps) {
  const property = await getActivePropertyBySlug(params.slug);
  if (!property) notFound();

  const cardData = toCardData(property);
  const pricing = getCardPriceAndSecondary(cardData);
  const badges = getPropertyBadges(cardData);
  const eyebrow = getPropertyOriginEyebrow(cardData);
  const specs = propertySpecs(cardData);
  const coverPhoto = property.fotos?.[0] || null;
  const locationLabel =
    [property.bairro, property.cidade, property.estado].filter(Boolean).join(", ") ||
    "Ceará";
  const showFullPageLink = property.exibirNaLandingPage !== false;

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col">
      {/* Barra compacta superior */}
      <header className="border-b border-border/60 bg-card/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-connect-blue text-white flex items-center justify-center font-black text-xs shadow-sm">
              CP
            </div>
            <span className="text-sm font-bold tracking-tight text-foreground">
              {SITE_CONFIG.name}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Canal Oficial</span>
          </span>
        </div>
      </header>

      {/* Grid Mobile-First: [1. Resumo Capa] -> [2. Formulário na 1ª dobra] -> [3. Destaques] */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-7 items-start">
          {/* Bloco 1: Hero compacto do empreendimento */}
          <section className="lg:col-span-7 rounded-2xl overflow-hidden bg-card border border-border shadow-sm">
            <div className="relative h-44 sm:h-64 w-full bg-gradient-to-br from-connect-blue/15 via-muted to-muted">
              {coverPhoto ? (
                <img
                  src={coverPhoto}
                  alt={property.nome}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                  <Building2 className="w-10 h-10 text-connect-blue/50 mb-1" />
                  <span className="text-xs font-semibold">{property.nome}</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20" />

              <div className="absolute top-3 left-3 right-3 flex items-center gap-1.5 flex-wrap">
                {badges.map((b) => (
                  <span
                    key={b.label}
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow ${b.className}`}
                  >
                    {b.label}
                  </span>
                ))}
              </div>

              <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-platz-gold block">
                  {eyebrow}
                </span>
                <h1 className="text-lg sm:text-2xl font-extrabold leading-tight drop-shadow">
                  {property.nome}
                </h1>
                <p className="flex items-center gap-1 text-xs text-white/90 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-platz-gold shrink-0" />
                  <span className="truncate">{locationLabel}</span>
                </p>
              </div>
            </div>

            {/* Faixa rápida de preço logo abaixo da foto */}
            <div className="px-4 py-3 bg-muted/30 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
                  {pricing.primaryLabel}
                </span>
                <span className="text-base sm:text-xl font-black text-connect-blue">
                  {pricing.primaryValue}
                </span>
              </div>
              {specs.length > 0 && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {specs.slice(0, 3).map((s) => {
                    const Icon = SPEC_ICONS[s.key] || Maximize;
                    return (
                      <span key={s.key} className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Icon className="w-3.5 h-3.5 text-connect-blue" />
                        <span>{s.value}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Bloco 2: Formulário aberto imediatamente na 1ª dobra mobile / sticky no desktop */}
          <aside className="lg:col-span-5 lg:row-span-2 lg:sticky lg:top-6">
            <PropertyCaptureFormCard
              propertyId={property.id}
              propertyNome={property.nome}
              propertyCidade={property.cidade}
              propertySlug={property.slug}
            />
          </aside>

          {/* Bloco 3: Diferenciais + opção de ver ficha completa */}
          <section className="lg:col-span-7 rounded-2xl bg-card border border-border p-4 sm:p-5 space-y-4">
            {property.descricao && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5 border-l-[3px] border-connect-blue pl-2">
                  Sobre o Empreendimento
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-4">
                  {property.descricao}
                </p>
              </div>
            )}

            {property.diferenciais && property.diferenciais.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 border-l-[3px] border-connect-blue pl-2">
                  Destaques & Lazer
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {property.diferenciais.slice(0, 6).map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 text-xs font-medium text-foreground bg-muted/40 border border-border/60 rounded-lg px-2.5 py-1.5"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showFullPageLink && (
              <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  Quer explorar todas as fotos e o mapa?
                </span>
                <Link
                  href={`/imoveis/${encodeURIComponent(property.slug)}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-connect-blue hover:underline shrink-0"
                >
                  <span>Ver ficha completa</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
