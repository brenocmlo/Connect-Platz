"use client";

import React from "react";
import { Building2, CheckCircle2, Briefcase, DollarSign, Home, Palmtree } from "lucide-react";
import { StatCard } from "@/components/crm/primitives/StatCard";

interface PropertyStatCardsProps {
  totalEmpreendimentos: number;
  totalAtivos: number;
  totalConstrutoras: number;
  totalVgv: number;
  isAluguel?: boolean;
  totalImoveis?: number;
  totalParaMorar?: number;
  totalTemporada?: number;
}

export function PropertyStatCards({
  totalEmpreendimentos,
  totalAtivos,
  totalConstrutoras,
  totalVgv,
  isAluguel,
  totalImoveis = 0,
  totalParaMorar = 0,
  totalTemporada = 0,
}: PropertyStatCardsProps) {
  if (isAluguel) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="TOTAL DE IMÓVEIS"
          value={totalImoveis}
          icon={Building2}
          iconColor="text-connect-blue bg-connect-blue/10"
          legend="Casas, aptos e condomínios"
        />

        <StatCard
          label="ATIVOS NA VITRINE"
          value={totalAtivos}
          icon={CheckCircle2}
          iconColor="text-emerald-500 bg-emerald-500/10"
          legend="Publicados no portal público"
        />

        <StatCard
          label="PARA MORAR (ANUAL)"
          value={totalParaMorar}
          icon={Home}
          iconColor="text-emerald-600 bg-emerald-500/10"
          legend="Locação residencial/comercial"
        />

        <StatCard
          label="TEMPORADA (DIÁRIA)"
          value={totalTemporada}
          icon={Palmtree}
          iconColor="text-amber-500 bg-amber-500/10"
          legend="Casas e flats de veraneio"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label="TOTAL DE EMPREENDIMENTOS"
        value={totalEmpreendimentos}
        icon={Building2}
        iconColor="text-connect-blue bg-connect-blue/10"
        legend="Cadastrados no catálogo"
      />

      <StatCard
        label="EMPREENDIMENTOS ATIVOS"
        value={totalAtivos}
        icon={CheckCircle2}
        iconColor="text-emerald-500 bg-emerald-500/10"
        legend="Publicados na vitrine pública"
      />

      <StatCard
        label="CONSTRUTORAS PARCEIRAS"
        value={totalConstrutoras}
        icon={Briefcase}
        iconColor="text-amber-500 bg-amber-500/10"
        legend="Construtoras distintas no catálogo"
      />

      <StatCard
        label="VGV TOTAL DO CATÁLOGO"
        value={totalVgv}
        isCurrency={true}
        prefix="R$ "
        icon={DollarSign}
        iconColor="text-connect-blue bg-connect-blue/10"
        legend="Soma dos valores de venda cadastrados"
      />
    </div>
  );
}
