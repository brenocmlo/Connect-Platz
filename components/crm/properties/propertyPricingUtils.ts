// Utilitários puros de precificação e normalização de estágio por modalidade de imóvel.
import type { PropertyModalidadeOption, UserModalityGroup } from "@/lib/domain/properties/modalityScope";
import type { PropertyCardData } from "./PropertyProductCard";

export const DEFAULT_CLAUSULA_REPASSE =
  "O imóvel permanece registrado em nome do titular originário. O adquirente assume o pagamento contínuo das parcelas. Se houver atraso superior a 3 meses (90 dias), haverá quebra de contrato com perda integral dos valores pagos e retomada do imóvel.";

export interface PropertyPricingValue {
  valorVenda: string;
  valorDiaria: string;
  taxaLimpeza: string;
  valorAluguel: string;
  valorCondominio: string;
  valorIptu: string;
  valorRepasse: string;
  entradaRepasse: string;
  parcelasRepasse: string;
  valorParcelaRepasse: string;
  saldoDevedor: string;
  parcelaMensal: string;
  titularOriginario: string;
  clausulaRepasse: string;
}

export const EMPTY_PRICING: PropertyPricingValue = {
  valorVenda: "",
  valorDiaria: "",
  taxaLimpeza: "",
  valorAluguel: "",
  valorCondominio: "",
  valorIptu: "",
  valorRepasse: "",
  entradaRepasse: "",
  parcelasRepasse: "",
  valorParcelaRepasse: "",
  saldoDevedor: "",
  parcelaMensal: "",
  titularOriginario: "",
  clausulaRepasse: DEFAULT_CLAUSULA_REPASSE,
};

const toStr = (v: unknown) => (v !== null && v !== undefined && v !== "" ? String(v) : "");
const toNum = (v: string) => (v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null);

export function pricingFromProperty(p: PropertyCardData): PropertyPricingValue {
  return {
    valorVenda: toStr(p.valorVenda),
    valorDiaria: toStr(p.valorDiaria),
    taxaLimpeza: toStr(p.taxaLimpeza),
    valorAluguel: toStr(p.valorAluguel),
    valorCondominio: toStr(p.valorCondominio),
    valorIptu: toStr(p.valorIptu),
    valorRepasse: toStr(p.valorRepasse),
    entradaRepasse: toStr(p.entradaRepasse),
    parcelasRepasse: toStr(p.parcelasRepasse),
    valorParcelaRepasse: toStr(p.valorParcelaRepasse),
    saldoDevedor: toStr(p.saldoDevedor),
    parcelaMensal: toStr(p.parcelaMensal),
    titularOriginario: p.titularOriginario || "",
    clausulaRepasse: p.clausulaRepasse || DEFAULT_CLAUSULA_REPASSE,
  };
}

export function resolveEstagioForModality(
  modalidade: string,
  estagioObra: string,
  isEmpreendimento: boolean
): string | null {
  if (modalidade === "VERANEIO_TEMPORADA" || modalidade === "VERANEIO") return null;
  if (modalidade === "LOCACAO_ANUAL") return "Pronto para Morar";
  const clean = (estagioObra || "").trim();
  if (!clean || clean.toLowerCase().includes("temporada")) {
    return isEmpreendimento ? "Lançamento" : "Pronto para Morar";
  }
  return clean;
}

/**
 * Monta o payload financeiro limpo. Quando um admin vertical edita um imóvel AMBOS,
 * envia apenas os campos da sua vertical para não sobrescrever os valores da outra carteira.
 */
export function buildPropertyPricingPayload(
  modalidade: PropertyModalidadeOption | string,
  v: PropertyPricingValue,
  verticalScopeForAmbos: UserModalityGroup = "AMBOS"
): Record<string, number | string | null> {
  if (modalidade === "AMBOS" && verticalScopeForAmbos === "VENDA") {
    return { valorVenda: toNum(v.valorVenda) };
  }
  if (modalidade === "AMBOS" && verticalScopeForAmbos === "ALUGUEL") {
    return { valorDiaria: toNum(v.valorDiaria), taxaLimpeza: toNum(v.taxaLimpeza) };
  }

  const nulled = {
    valorVenda: null as number | null,
    valorDiaria: null as number | null,
    taxaLimpeza: null as number | null,
    valorAluguel: null as number | null,
    valorCondominio: null as number | null,
    valorIptu: null as number | null,
    valorRepasse: null as number | null,
    entradaRepasse: null as number | null,
    parcelasRepasse: null as number | null,
    valorParcelaRepasse: null as number | null,
    saldoDevedor: null as number | null,
    parcelaMensal: null as number | null,
    titularOriginario: null as string | null,
    clausulaRepasse: null as string | null,
  };

  if (modalidade === "VENDA") return { ...nulled, valorVenda: toNum(v.valorVenda) };
  if (modalidade === "LOCACAO_ANUAL") {
    return {
      ...nulled,
      valorAluguel: toNum(v.valorAluguel),
      valorCondominio: toNum(v.valorCondominio),
      valorIptu: toNum(v.valorIptu),
    };
  }
  if (modalidade === "VERANEIO_TEMPORADA" || modalidade === "VERANEIO") {
    return { ...nulled, valorDiaria: toNum(v.valorDiaria), taxaLimpeza: toNum(v.taxaLimpeza) };
  }
  if (modalidade === "REPASSE") {
    const rep = toNum(v.valorRepasse);
    const saldo = toNum(v.saldoDevedor);
    return {
      ...nulled,
      valorRepasse: rep,
      saldoDevedor: saldo,
      valorVenda: rep !== null ? rep + (saldo || 0) : null,
      entradaRepasse: toNum(v.entradaRepasse),
      parcelasRepasse: toNum(v.parcelasRepasse),
      valorParcelaRepasse: toNum(v.valorParcelaRepasse),
      parcelaMensal: toNum(v.parcelaMensal),
      titularOriginario: v.titularOriginario.trim() || null,
      clausulaRepasse: v.clausulaRepasse.trim() || null,
    };
  }
  return {
    ...nulled,
    valorVenda: toNum(v.valorVenda),
    valorDiaria: toNum(v.valorDiaria),
    taxaLimpeza: toNum(v.taxaLimpeza),
  };
}
