"use client";

import React, { useEffect, useState } from "react";
import { Building2, Sparkles, Globe, Loader2 } from "lucide-react";
import { useCrm } from "@/components/crm/CrmContext";
import {
  getAllowedPropertyModalities,
  getDefaultPropertyModalidade,
  isModalidadeAllowedForRole,
  PropertyModalidadeOption,
  resolveRoleModalityGroup,
} from "@/lib/domain/properties/modalityScope";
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
  PropertyPricingFields,
  PropertyPricingValue,
  resolveEstagioForModality,
} from "./PropertyPricingFields";

interface NewEmpreendimentoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function NewEmpreendimentoModal({ isOpen, onClose, onSuccess }: NewEmpreendimentoModalProps) {
  const { user } = useCrm();
  const isAluguelVertical = resolveRoleModalityGroup(user?.role) === "ALUGUEL";
  const allowedModalities = getAllowedPropertyModalities(user?.role, true);
  const defaultModalidade = getDefaultPropertyModalidade(user?.role);

  const [nome, setNome] = useState("");
  const [construtora, setConstrutora] = useState("");
  const [modalidade, setModalidade] = useState<PropertyModalidadeOption>(defaultModalidade);
  const [estagioObra, setEstagioObra] = useState("Lançamento");
  const [pricing, setPricing] = useState<PropertyPricingValue>(EMPTY_PRICING);
  const [location, setLocation] = useState(EMPTY_LOCATION);
  const [tipologia, setTipologia] = useState(EMPTY_TIPOLOGIA);
  const [descricao, setDescricao] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [exibirNaLandingPage, setExibirNaLandingPage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNome("");
    setConstrutora("");
    setModalidade(getDefaultPropertyModalidade(user?.role));
    setEstagioObra("Lançamento");
    setPricing(EMPTY_PRICING);
    setLocation(EMPTY_LOCATION);
    setTipologia(EMPTY_TIPOLOGIA);
    setDescricao("");
    setFotos([]);
    setExibirNaLandingPage(true);
    setError(null);
  }, [isOpen, user?.role]);

  useEffect(() => {
    if (!isOpen) return;
    if (!isModalidadeAllowedForRole(modalidade, user?.role, true)) {
      setModalidade(defaultModalidade);
    }
  }, [isOpen, user?.role, modalidade, defaultModalidade]);

  const showEstagioObra = modalidade !== "VERANEIO_TEMPORADA" && modalidade !== "LOCACAO_ANUAL";
  const isRentalModality = modalidade === "VERANEIO_TEMPORADA" || modalidade === "LOCACAO_ANUAL";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          construtora: construtora.trim() || null,
          tipoCadastro: "EMPREENDIMENTO",
          exibirNaLandingPage,
          modalidade,
          estagioObra: resolveEstagioForModality(modalidade, estagioObra, true),
          ...buildPropertyPricingPayload(modalidade, pricing),
          ...locationPayload(location),
          descricao: descricao || null,
          fotos,
          caracteristicas: tipologiaPayload(tipologia),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Erro ao cadastrar empreendimento.");
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Erro ao cadastrar empreendimento.");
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
        form="novo-empreendimento-form"
        disabled={loading}
        className="flex items-center gap-1.5 rounded-lg bg-connect-blue px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-connect-blue/20 transition-all hover:scale-[1.02] hover:bg-connect-deep-blue disabled:opacity-60"
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {loading ? "Cadastrando..." : isAluguelVertical ? "Cadastrar Condomínio" : "Cadastrar Empreendimento"}
      </button>
    </div>
  );

  return (
    <PropertyModalShell
      open={isOpen}
      onClose={onClose}
      title={isAluguelVertical ? "Cadastrar Condomínio / Prédio" : "Cadastrar Novo Empreendimento"}
      subtitle={
        isAluguelVertical
          ? "Adicione condomínios ou edifícios inteiros com múltiplas unidades para locação ou temporada."
          : "Adicione lançamentos e condomínios ao catálogo da imobiliária."
      }
      icon={
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-connect-blue/10 text-connect-blue">
          <Building2 className="h-5 w-5" />
        </div>
      }
      footer={footer}
    >
      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <form id="novo-empreendimento-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="emp-nome" className={fieldLabel}>
              {isRentalModality ? "Nome do Condomínio / Edifício *" : "Nome do Empreendimento *"}
            </label>
            <input id="emp-nome" type="text" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Residencial Jardins" className={fieldInput} />
          </div>
          <div>
            <label htmlFor="emp-construtora" className={fieldLabel}>
              {isRentalModality ? "Administradora / Incorporadora (Opcional)" : "Construtora / Incorporadora"}
            </label>
            <input
              id="emp-construtora"
              type="text"
              value={construtora}
              onChange={(e) => setConstrutora(e.target.value)}
              placeholder={isRentalModality ? "Opcional" : "Nome da construtora"}
              className={fieldInput}
            />
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-3 ${showEstagioObra ? "sm:grid-cols-2" : "sm:grid-cols-1"}`}>
          <div>
            <label htmlFor="emp-modalidade" className={fieldLabel}>Modalidade</label>
            <SelectWithChevron>
              <select
                id="emp-modalidade"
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
          {showEstagioObra && (
            <div>
              <label htmlFor="emp-estagio" className={fieldLabel}>Estágio da Obra</label>
              <SelectWithChevron>
                <select id="emp-estagio" value={estagioObra} onChange={(e) => setEstagioObra(e.target.value)} className={fieldSelect}>
                  <option value="Lançamento">Lançamento</option>
                  <option value="Em Obras">Em Obras</option>
                  <option value="Pronto para Morar">Pronto para Morar</option>
                </select>
              </SelectWithChevron>
            </div>
          )}
        </div>

        <PropertyPricingFields
          idPrefix="emp"
          modalidade={modalidade}
          isEmpreendimento={true}
          value={pricing}
          onChange={setPricing}
        />

        <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Sparkles className="h-3.5 w-3.5 text-platz-gold" />
            Tipologia Comercial Padrão
          </span>
          <PropertyTipologiaFields idPrefix="emp" value={tipologia} onChange={setTipologia} />
        </div>

        <PropertyLocationFields idPrefix="emp" value={location} onChange={setLocation} />

        <ImageUploadZone images={fotos} onChange={setFotos} label="Fotos do Empreendimento (Capa e Galeria)" />

        <div>
          <label htmlFor="emp-descricao" className={fieldLabel}>Descrição Comercial</label>
          <textarea id="emp-descricao" rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Destaques, proximidades e infraestrutura do condomínio..." className={fieldTextarea} />
        </div>

        <label htmlFor="emp-landing" className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/30 p-3 transition-colors hover:border-connect-blue/40">
          <input id="emp-landing" type="checkbox" checked={exibirNaLandingPage} onChange={(e) => setExibirNaLandingPage(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer accent-connect-blue" />
          <span>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Globe className="h-3.5 w-3.5 text-connect-blue" /> Exibir na vitrine pública (site)
            </span>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">O condomínio fica visível para visitantes do portal.</span>
          </span>
        </label>
      </form>
    </PropertyModalShell>
  );
}
