"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Pencil, Globe, Loader2, ShieldAlert } from "lucide-react";
import { useCrm } from "@/components/crm/CrmContext";
import { formatCep } from "@/lib/services/location";
import {
  getAllowedPropertyModalities,
  PropertyModalidadeOption,
  resolveRoleModalityGroup,
} from "@/lib/domain/properties/modalityScope";
import type { PropertyCardData } from "./PropertyProductCard";
import { PROPERTY_DIFERENCIAIS } from "./NewImovelAvulsoModal";
import { ImageUploadZone } from "./ImageUploadZone";
import {
  PropertyModalShell,
  SelectWithChevron,
  fieldInput,
  fieldLabel,
  fieldSelect,
  fieldTextarea,
} from "./PropertyModalShell";
import {
  EMPTY_LOCATION,
  EMPTY_TIPOLOGIA,
  PropertyLocationFields,
  PropertyTipologiaFields,
  locationPayload,
  tipologiaPayload,
} from "./PropertyLocationFields";
import {
  buildPropertyPricingPayload,
  EMPTY_PRICING,
  pricingFromProperty,
  PropertyPricingFields,
  PropertyPricingValue,
  resolveEstagioForModality,
} from "./PropertyPricingFields";

interface EditPropertyModalProps {
  property: PropertyCardData | null;
  onClose: () => void;
  onSuccess: (updated: PropertyCardData) => void;
}

const toTipStr = (v: unknown) => (v !== null && v !== undefined && v !== "" ? String(v) : "");

export function EditPropertyModal({ property, onClose, onSuccess }: EditPropertyModalProps) {
  const { user } = useCrm();
  const modalityGroup = resolveRoleModalityGroup(user?.role);

  const [nome, setNome] = useState("");
  const [tipoCadastro, setTipoCadastro] = useState<"AVULSO" | "EMPREENDIMENTO">("AVULSO");
  const [construtora, setConstrutora] = useState("");
  const [modalidade, setModalidade] = useState<PropertyModalidadeOption>("VENDA");
  const [estagioObra, setEstagioObra] = useState("Pronto para Morar");
  const [pricing, setPricing] = useState<PropertyPricingValue>(EMPTY_PRICING);
  const [location, setLocation] = useState(EMPTY_LOCATION);
  const [tipologia, setTipologia] = useState(EMPTY_TIPOLOGIA);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [fotos, setFotos] = useState<string[]>([]);
  const [descricao, setDescricao] = useState("");
  const [exibirNaLandingPage, setExibirNaLandingPage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAmbosLocked = property?.modalidade === "AMBOS" && modalityGroup !== "AMBOS";
  const allowedModalities = useMemo(
    () => getAllowedPropertyModalities(user?.role, tipoCadastro === "EMPREENDIMENTO" || modalidade === "AMBOS"),
    [user?.role, tipoCadastro, modalidade]
  );

  useEffect(() => {
    if (!property) return;
    const rawMod = property.modalidade === "VERANEIO" ? "VERANEIO_TEMPORADA" : (property.modalidade || "VENDA");
    const c = property.caracteristicas || {};
    setNome(property.nome || "");
    setTipoCadastro(property.tipoCadastro === "AVULSO" ? "AVULSO" : "EMPREENDIMENTO");
    setConstrutora(property.construtora || "");
    setModalidade(rawMod as PropertyModalidadeOption);
    setEstagioObra(
      property.estagioObra && !property.estagioObra.toLowerCase().includes("temporada")
        ? property.estagioObra
        : property.tipoCadastro === "AVULSO"
        ? "Pronto para Morar"
        : "Lançamento"
    );
    setPricing(pricingFromProperty(property));
    setLocation({
      cep: property.cep ? formatCep(property.cep) : "",
      cidade: property.cidade || "",
      estado: property.estado || "CE",
      bairro: property.bairro || "",
      endereco: property.endereco || "",
      latitude: property.latitude ?? null,
      longitude: property.longitude ?? null,
      logradouroCep: property.endereco || "",
    });
    setTipologia({
      area_m2: toTipStr(c.area_m2),
      quartos: toTipStr(c.quartos),
      suites: toTipStr(c.suites),
      vagas: toTipStr(c.vagas),
    });
    setSelectedTags(Array.isArray(property.diferenciais) ? property.diferenciais : []);
    setFotos(Array.isArray(property.fotos) ? property.fotos : []);
    setDescricao(property.descricao || "");
    setExibirNaLandingPage(property.exibirNaLandingPage !== false);
    setError(null);
  }, [property]);

  const availableTags = useMemo(
    () => Array.from(new Set([...PROPERTY_DIFERENCIAIS, ...selectedTags])),
    [selectedTags]
  );

  const toggleTag = (tag: string) =>
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const isEmpreendimento = tipoCadastro === "EMPREENDIMENTO";
  const isRentalModality = modalidade === "VERANEIO_TEMPORADA" || modalidade === "LOCACAO_ANUAL";
  const showEstagioObra =
    !isRentalModality && !(isAmbosLocked && modalityGroup === "ALUGUEL");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!property) return;
    setLoading(true);
    setError(null);
    try {
      const payload: Record<string, any> = {
        nome,
        tipoCadastro,
        construtora: isEmpreendimento ? construtora.trim() || null : null,
        exibirNaLandingPage,
        ...buildPropertyPricingPayload(modalidade, pricing, isAmbosLocked ? modalityGroup : "AMBOS"),
        ...locationPayload(location),
        caracteristicas: {
          ...(property.caracteristicas || {}),
          ...tipologiaPayload(tipologia),
        },
        diferenciais: selectedTags,
        fotos,
        descricao: descricao || null,
      };

      // Limpa chaves de tipologia esvaziadas pelo usuário
      for (const key of ["area_m2", "quartos", "suites", "vagas"] as const) {
        if (tipologia[key] === "") delete payload.caracteristicas[key];
      }

      if (!isAmbosLocked) {
        payload.modalidade = modalidade;
        payload.estagioObra = resolveEstagioForModality(modalidade, estagioObra, isEmpreendimento);
      } else if (modalityGroup === "VENDA") {
        payload.estagioObra = resolveEstagioForModality("AMBOS", estagioObra, isEmpreendimento);
      }

      const res = await fetch(`/api/properties/${property.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao atualizar imóvel.");
      onSuccess(data.property);
      onClose();
    } catch (err: any) {
      setError(err.message || "Erro ao salvar alterações.");
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <div className="flex justify-end gap-2">
      <button type="button" onClick={onClose} className="rounded-lg px-4 py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
        Cancelar
      </button>
      <button
        type="submit"
        form="editar-imovel-form"
        disabled={loading}
        className="flex items-center gap-1.5 rounded-lg bg-connect-blue px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-connect-blue/20 transition-all hover:scale-[1.02] hover:bg-connect-deep-blue disabled:opacity-60"
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {loading ? "Salvando..." : "Salvar Alterações"}
      </button>
    </div>
  );

  return (
    <PropertyModalShell
      open={Boolean(property)}
      onClose={onClose}
      title="Editar Dados do Imóvel"
      subtitle="Atualize valores, modalidade, encargos, localização, tipologia e fotos."
      icon={
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-connect-blue/10 text-connect-blue">
          <Pencil className="h-5 w-5" />
        </div>
      }
      footer={footer}
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {isAmbosLocked && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-800 dark:text-amber-300">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Imóvel compartilhado (<strong>Venda &amp; Temporada</strong>): a modalidade permanece preservada e você edita os valores da sua carteira sem afetar a outra vertical.
          </span>
        </div>
      )}

      <form id="editar-imovel-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="edit-nome" className={fieldLabel}>Título / Nome do Imóvel *</label>
            <input id="edit-nome" type="text" required value={nome} onChange={(e) => setNome(e.target.value)} className={fieldInput} />
          </div>
          <div>
            <label htmlFor="edit-tipo" className={fieldLabel}>Estrutura</label>
            <SelectWithChevron>
              <select
                id="edit-tipo"
                value={tipoCadastro}
                onChange={(e) => setTipoCadastro(e.target.value as "AVULSO" | "EMPREENDIMENTO")}
                className={fieldSelect}
              >
                <option value="AVULSO">Imóvel Avulso (Casa/Apto)</option>
                <option value="EMPREENDIMENTO">{isRentalModality ? "Condomínio / Prédio" : "Empreendimento"}</option>
              </select>
            </SelectWithChevron>
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-3 ${showEstagioObra || isEmpreendimento ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
          {!isAmbosLocked && (
            <div>
              <label htmlFor="edit-modalidade" className={fieldLabel}>Modalidade / Finalidade</label>
              <SelectWithChevron>
                <select
                  id="edit-modalidade"
                  value={modalidade}
                  onChange={(e) => setModalidade(e.target.value as PropertyModalidadeOption)}
                  className={fieldSelect}
                >
                  {allowedModalities.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </SelectWithChevron>
            </div>
          )}

          {showEstagioObra && (
            <div>
              <label htmlFor="edit-estagio" className={fieldLabel}>Estágio da Obra</label>
              <SelectWithChevron>
                <select id="edit-estagio" value={estagioObra} onChange={(e) => setEstagioObra(e.target.value)} className={fieldSelect}>
                  <option value="Lançamento">Lançamento</option>
                  <option value="Em Obras">Em Obras</option>
                  <option value="Pronto para Morar">Pronto para Morar</option>
                </select>
              </SelectWithChevron>
            </div>
          )}

          {isEmpreendimento && (
            <div className={showEstagioObra && !isAmbosLocked ? "sm:col-span-2" : ""}>
              <label htmlFor="edit-construtora" className={fieldLabel}>
                {isRentalModality ? "Condomínio / Administradora (Opcional)" : "Construtora / Incorporadora"}
              </label>
              <input id="edit-construtora" type="text" value={construtora} onChange={(e) => setConstrutora(e.target.value)} placeholder="Opcional" className={fieldInput} />
            </div>
          )}
        </div>

        <PropertyPricingFields
          idPrefix="edit"
          modalidade={modalidade}
          isEmpreendimento={isEmpreendimento}
          value={pricing}
          onChange={setPricing}
          verticalScopeForAmbos={isAmbosLocked ? modalityGroup : "AMBOS"}
        />

        <PropertyLocationFields idPrefix="edit" value={location} onChange={setLocation} />

        <div className="rounded-xl border border-border bg-muted/40 p-3">
          <PropertyTipologiaFields idPrefix="edit" value={tipologia} onChange={setTipologia} />
        </div>

        <div>
          <span className={fieldLabel}>Diferenciais</span>
          <div className="flex flex-wrap gap-1.5">
            {availableTags.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={active}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active ? "border-connect-blue bg-connect-blue/10 text-connect-blue" : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active ? "✓ " : "+ "}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <ImageUploadZone images={fotos} onChange={setFotos} label="Fotos do Imóvel (Capa e Galeria)" />

        <div>
          <label htmlFor="edit-descricao" className={fieldLabel}>Descrição</label>
          <textarea id="edit-descricao" rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={fieldTextarea} />
        </div>

        <label htmlFor="edit-landing" className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/30 p-3 transition-colors hover:border-connect-blue/40">
          <input id="edit-landing" type="checkbox" checked={exibirNaLandingPage} onChange={(e) => setExibirNaLandingPage(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer accent-connect-blue" />
          <span>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Globe className="h-3.5 w-3.5 text-connect-blue" /> Exibir na vitrine pública (site)
            </span>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">O imóvel fica visível para visitantes do portal.</span>
          </span>
        </label>
      </form>
    </PropertyModalShell>
  );
}
