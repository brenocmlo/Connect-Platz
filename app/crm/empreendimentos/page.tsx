"use client";

import React, { useState, useEffect } from "react";
import { Building2, Globe, ExternalLink } from "lucide-react";
import { useCrm } from "@/components/crm/CrmContext";
import { PageHeader } from "@/components/crm/PageHeader";
import { PropertyStatCards } from "@/components/crm/properties/PropertyStatCards";
import { PropertyListSection } from "@/components/crm/properties/PropertyListSection";
import { SiteSettingsTab } from "@/components/crm/properties/SiteSettingsTab";
import { PropertyCardData } from "@/components/crm/properties/PropertyProductCard";
import { PropertyDetailsModal } from "@/components/crm/properties/PropertyDetailsModal";
import { PublishLandingModal } from "@/components/crm/properties/PublishLandingModal";
import { PropertyMaterialsModal } from "@/components/crm/properties/PropertyMaterialsModal";
import { NewEmpreendimentoModal } from "@/components/crm/properties/NewEmpreendimentoModal";
import { NewImovelAvulsoModal } from "@/components/crm/properties/NewImovelAvulsoModal";
import { EditPropertyModal } from "@/components/crm/properties/EditPropertyModal";
import { EditPropertyImageModal } from "@/components/crm/properties/EditPropertyImageModal";
import { DeletePropertyModal } from "@/components/crm/properties/DeletePropertyModal";
import { canDeletePropertyForRole, canEditPropertyForRole } from "@/lib/domain/properties/modalityScope";

export default function EmpreendimentosPage() {
  const { user, setActionMessage } = useCrm();
  const canManage =
    user?.role === "ADMINISTRADOR" ||
    user?.role === "ADMINISTRADOR_VENDA" ||
    user?.role === "ADMINISTRADOR_ALUGUEL";
  const isAluguel =
    user?.role === "ADMINISTRADOR_ALUGUEL" ||
    user?.role === "FINANCEIRO_ALUGUEL" ||
    user?.role === "CORRETOR_ALUGUEL";

  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeMainTab, setActiveMainTab] = useState<"LISTA" | "CONFIG_SITE">("LISTA");
  const [properties, setProperties] = useState<PropertyCardData[]>([]);
  const [loading, setLoading] = useState(true);

  // Modais
  const [selectedDetailsProperty, setSelectedDetailsProperty] = useState<PropertyCardData | null>(null);
  const [editingProperty, setEditingProperty] = useState<PropertyCardData | null>(null);
  const [publishModalProperty, setPublishModalProperty] = useState<PropertyCardData | null>(null);
  const [materialsProperty, setMaterialsProperty] = useState<PropertyCardData | null>(null);
  const [editImageProperty, setEditImageProperty] = useState<PropertyCardData | null>(null);
  const [isNewEmpModalOpen, setIsNewEmpModalOpen] = useState(false);
  const [isNewAvulsoModalOpen, setIsNewAvulsoModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ property: PropertyCardData; permanent: boolean } | null>(null);
  const [deletingProperty, setDeletingProperty] = useState(false);

  const applyUpdatedProperty = (updated: PropertyCardData) => {
    setProperties((prev) => prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)));
    setSelectedDetailsProperty((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
    setPublishModalProperty((prev) => (prev && prev.id === updated.id ? { ...prev, ...updated } : prev));
  };

  const notify = (msg: string, ms = 3500) => {
    setActionMessage(msg);
    setTimeout(() => setActionMessage(null), ms);
  };

  const readError = async (res: Response, fallback: string) =>
    ((await res.json().catch(() => null)) as { error?: string } | null)?.error || fallback;

  const loadProperties = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await fetch("/api/properties", { cache: "no-store" });
      if (!res.ok) throw new Error(await readError(res, "Não foi possível carregar o catálogo."));
      const data = await res.json();
      setProperties(data.properties || []);
    } catch (err: any) {
      console.error("Erro ao carregar propriedades:", err);
      setLoadError(err.message || "Não foi possível carregar o catálogo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperties();
  }, []);

  const handleToggleLandingPage = async (id: string, current: boolean) => {
    if (!canManage) return notify("Apenas administradores podem alterar a vitrine.");
    const apply = (value: boolean) => {
      setProperties((prev) => prev.map((p) => (p.id === id ? { ...p, exibirNaLandingPage: value } : p)));
      setPublishModalProperty((prev) => (prev && prev.id === id ? { ...prev, exibirNaLandingPage: value } : prev));
    };
    apply(!current);
    try {
      const res = await fetch(`/api/properties/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exibirNaLandingPage: !current }),
      });
      if (!res.ok) throw new Error(await readError(res, "Não foi possível alterar a vitrine."));
      notify(!current ? "Imóvel publicado na vitrine com sucesso!" : "Imóvel ocultado da vitrine.");
    } catch (err: any) {
      apply(current);
      notify(err.message || "Não foi possível alterar a vitrine.");
    }
  };

  const requestDeleteProperty = (id: string, permanent = false) => {
    if (!canManage) return notify("Apenas administradores podem excluir imóveis.");
    const prop = properties.find((p) => p.id === id);
    if (!prop) return;
    if (!canDeletePropertyForRole(prop.modalidade, user?.role)) {
      return notify("Seu perfil não permite excluir imóveis desta modalidade.");
    }
    setDeleteTarget({ property: prop, permanent });
  };

  const handleConfirmDeleteProperty = async (permanent: boolean) => {
    if (!deleteTarget) return;
    const { property } = deleteTarget;
    setDeletingProperty(true);
    try {
      const url = permanent ? `/api/properties/${property.id}?permanent=true` : `/api/properties/${property.id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) throw new Error(await readError(res, "Não foi possível excluir o imóvel."));
      const data = await res.json();
      setProperties((prev) => prev.filter((p) => p.id !== property.id));
      setDeleteTarget(null);
      notify(data.message || (permanent ? "Imóvel apagado definitivamente!" : "Imóvel excluído com sucesso!"), 4000);
    } catch (err: any) {
      notify(err.message || "Não foi possível excluir o imóvel.");
    } finally {
      setDeletingProperty(false);
    }
  };

  const totalEmpreendimentos = properties.filter((p) => p.tipoCadastro !== "AVULSO").length;
  const totalAtivos = properties.filter((p) => p.exibirNaLandingPage !== false).length;
  const totalConstrutoras = new Set(
    properties.map((p) => (p.construtora || "").trim().toLowerCase()).filter(Boolean)
  ).size;
  const totalVgv = properties.reduce((acc, p) => acc + (Number(p.valorVenda) || 0), 0);
  const totalParaMorar = properties.filter(
    (p) => p.modalidade === "LOCACAO_ANUAL" || Boolean(p.valorAluguel)
  ).length;
  const totalTemporada = properties.filter(
    (p) =>
      p.modalidade === "VERANEIO_TEMPORADA" ||
      p.modalidade === "VERANEIO" ||
      p.modalidade === "AMBOS" ||
      Boolean(p.valorDiaria)
  ).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* 1. Header do Catálogo adaptado à vertical */}
      <PageHeader
        title={isAluguel ? "Imóveis de Locação & Temporada" : "Empreendimentos & Catálogo"}
        subtitle={
          isAluguel
            ? "Gerencie casas e apartamentos para morar, imóveis de temporada e presença na vitrine pública."
            : "Gerencie lançamentos, condomínios, materiais de vendas e presença na vitrine pública."
        }
        actionLabel={canManage ? (isAluguel ? "Novo Imóvel" : "Novo Empreendimento") : undefined}
        onActionClick={
          canManage
            ? () => (isAluguel ? setIsNewAvulsoModalOpen(true) : setIsNewEmpModalOpen(true))
            : undefined
        }
      >
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="bg-connect-blue/10 hover:bg-connect-blue/20 text-connect-blue border border-connect-blue/30 text-xs font-bold px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-sm"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Ver meu Site</span>
          <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
        </a>
      </PageHeader>

      {/* 2. Tabs Superiores */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="bg-muted/70 p-1 rounded-xl flex items-center gap-1 border border-border/50 w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveMainTab("LISTA")}
            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
              activeMainTab === "LISTA"
                ? "bg-card text-foreground shadow-sm border border-border/60"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="w-4 h-4 text-connect-blue" />
            <span>{isAluguel ? "Catálogo de Imóveis" : "Lista de Empreendimentos"}</span>
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setActiveMainTab("CONFIG_SITE")}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
                activeMainTab === "CONFIG_SITE"
                  ? "bg-card text-foreground shadow-sm border border-border/60"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Globe className="w-4 h-4 text-emerald-500" />
              <span>Configurações Site</span>
            </button>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{totalAtivos} imóveis online na vitrine</span>
        </div>
      </div>

      {/* 3. StatCards de Resumo */}
      <PropertyStatCards
        totalEmpreendimentos={totalEmpreendimentos}
        totalAtivos={totalAtivos}
        totalConstrutoras={totalConstrutoras}
        totalVgv={totalVgv}
        isAluguel={isAluguel}
        totalImoveis={properties.length}
        totalParaMorar={totalParaMorar}
        totalTemporada={totalTemporada}
      />

      {/* 4. Conteúdo da Aba Ativa */}
      {loading ? (
        <div className="text-center py-16 text-muted-foreground text-xs">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-connect-blue mx-auto mb-3" />
          Carregando catálogo de imóveis...
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/5 py-12 text-center text-xs">
          <p className="font-semibold text-red-600 dark:text-red-400">{loadError}</p>
          <button
            type="button"
            onClick={loadProperties}
            className="rounded-lg bg-connect-blue px-4 py-2 font-bold text-white transition-all hover:scale-[1.02]"
          >
            Tentar novamente
          </button>
        </div>
      ) : activeMainTab === "LISTA" || !canManage ? (
        <PropertyListSection
          properties={properties}
          onOpenDetails={(prop) => setSelectedDetailsProperty(prop)}
          onOpenEdit={canManage ? (prop) => setEditingProperty(prop) : undefined}
          onOpenPublishModal={(prop) => setPublishModalProperty(prop)}
          onOpenMaterials={(prop) => setMaterialsProperty(prop)}
          onOpenEditImage={canManage ? (prop) => setEditImageProperty(prop) : undefined}
          onOpenNewEmpModal={canManage ? () => setIsNewEmpModalOpen(true) : undefined}
          onOpenNewAvulsoModal={canManage ? () => setIsNewAvulsoModalOpen(true) : undefined}
          onToggleLandingPage={handleToggleLandingPage}
          onDeleteProperty={canManage ? (id) => requestDeleteProperty(id, false) : undefined}
          onPermanentDeleteProperty={canManage ? (id) => requestDeleteProperty(id, true) : undefined}
        />
      ) : (
        <SiteSettingsTab
          properties={properties}
          onToggleLandingPage={handleToggleLandingPage}
          onOpenEditImage={(prop) => setEditImageProperty(prop)}
        />
      )}

      {/* 5. Modais */}
      <NewEmpreendimentoModal
        isOpen={isNewEmpModalOpen}
        onClose={() => setIsNewEmpModalOpen(false)}
        onSuccess={() => {
          loadProperties();
          notify("Empreendimento cadastrado com sucesso!", 4000);
        }}
      />

      <NewImovelAvulsoModal
        isOpen={isNewAvulsoModalOpen}
        onClose={() => setIsNewAvulsoModalOpen(false)}
        onSuccess={() => {
          loadProperties();
          notify("Imóvel cadastrado com sucesso!", 4000);
        }}
      />

      <EditPropertyModal
        property={editingProperty}
        onClose={() => setEditingProperty(null)}
        onSuccess={(updated) => {
          applyUpdatedProperty(updated);
          notify("Imóvel atualizado com sucesso!", 4000);
        }}
      />

      <EditPropertyImageModal
        isOpen={Boolean(editImageProperty)}
        onClose={() => setEditImageProperty(null)}
        property={editImageProperty}
        onSuccess={(updated) => {
          applyUpdatedProperty(updated);
          notify("Foto de capa do imóvel atualizada com sucesso!");
        }}
      />

      <PropertyDetailsModal
        property={selectedDetailsProperty}
        onClose={() => setSelectedDetailsProperty(null)}
        onOpenMaterials={(prop) => setMaterialsProperty(prop)}
        onRequestEdit={
          selectedDetailsProperty && canEditPropertyForRole(selectedDetailsProperty.modalidade, user?.role)
            ? (prop) => setEditingProperty(prop)
            : undefined
        }
        onRequestDelete={
          selectedDetailsProperty && canDeletePropertyForRole(selectedDetailsProperty.modalidade, user?.role)
            ? (prop) => requestDeleteProperty(prop.id, false)
            : undefined
        }
      />

      <DeletePropertyModal
        property={deleteTarget?.property || null}
        defaultPermanent={Boolean(deleteTarget?.permanent)}
        deleting={deletingProperty}
        onClose={() => !deletingProperty && setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteProperty}
      />

      <PublishLandingModal
        isOpen={Boolean(publishModalProperty)}
        onClose={() => setPublishModalProperty(null)}
        property={publishModalProperty}
        onToggleLandingPage={handleToggleLandingPage}
      />

      <PropertyMaterialsModal
        isOpen={Boolean(materialsProperty)}
        onClose={() => setMaterialsProperty(null)}
        property={materialsProperty}
      />
    </div>
  );
}
