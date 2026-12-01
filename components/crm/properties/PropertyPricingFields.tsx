"use client";

import React from "react";
import type { PropertyModalidadeOption, UserModalityGroup } from "@/lib/domain/properties/modalityScope";
import { fieldInput, fieldLabel, fieldTextarea } from "./PropertyModalShell";
import type { PropertyPricingValue } from "./propertyPricingUtils";

export {
  DEFAULT_CLAUSULA_REPASSE,
  EMPTY_PRICING,
  pricingFromProperty,
  resolveEstagioForModality,
  buildPropertyPricingPayload,
} from "./propertyPricingUtils";
export type { PropertyPricingValue } from "./propertyPricingUtils";

interface PropertyPricingFieldsProps {
  idPrefix: string;
  modalidade: PropertyModalidadeOption | string;
  isEmpreendimento: boolean;
  value: PropertyPricingValue;
  onChange: (next: PropertyPricingValue) => void;
  /** Em edição de AMBOS por admin vertical, exibe apenas os inputs da sua vertical. */
  verticalScopeForAmbos?: UserModalityGroup;
}

export function PropertyPricingFields({
  idPrefix,
  modalidade,
  isEmpreendimento,
  value,
  onChange,
  verticalScopeForAmbos = "AMBOS",
}: PropertyPricingFieldsProps) {
  const set = (patch: Partial<PropertyPricingValue>) => onChange({ ...value, ...patch });
  const req = !isEmpreendimento;

  if (modalidade === "VENDA" || (modalidade === "AMBOS" && verticalScopeForAmbos === "VENDA")) {
    return (
      <div>
        <label htmlFor={`${idPrefix}-venda`} className={fieldLabel}>
          {isEmpreendimento ? "Preço a partir de (R$)" : "Valor de Venda (R$) *"}
        </label>
        <input
          id={`${idPrefix}-venda`}
          type="number"
          min="0"
          step="0.01"
          required={req && modalidade === "VENDA"}
          value={value.valorVenda}
          onChange={(e) => set({ valorVenda: e.target.value })}
          placeholder="Ex.: 750000"
          className={fieldInput}
        />
      </div>
    );
  }

  if (modalidade === "LOCACAO_ANUAL") {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`${idPrefix}-aluguel`} className={fieldLabel}>
            {isEmpreendimento ? "Aluguel a partir de (R$/mês)" : "Aluguel Mensal (R$) *"}
          </label>
          <input
            id={`${idPrefix}-aluguel`}
            type="number"
            min="0"
            step="0.01"
            required={req}
            value={value.valorAluguel}
            onChange={(e) => set({ valorAluguel: e.target.value })}
            placeholder="Ex.: 3200"
            className={fieldInput}
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-condominio`} className={fieldLabel}>
            Condomínio (R$ — opcional)
          </label>
          <input
            id={`${idPrefix}-condominio`}
            type="number"
            min="0"
            step="0.01"
            value={value.valorCondominio}
            onChange={(e) => set({ valorCondominio: e.target.value })}
            placeholder="Opcional (ex.: casa isenta)"
            className={fieldInput}
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-iptu`} className={fieldLabel}>
            IPTU (R$ — opcional)
          </label>
          <input
            id={`${idPrefix}-iptu`}
            type="number"
            min="0"
            step="0.01"
            value={value.valorIptu}
            onChange={(e) => set({ valorIptu: e.target.value })}
            placeholder="Opcional"
            className={fieldInput}
          />
        </div>
      </div>
    );
  }

  if (
    modalidade === "VERANEIO_TEMPORADA" ||
    modalidade === "VERANEIO" ||
    (modalidade === "AMBOS" && verticalScopeForAmbos === "ALUGUEL")
  ) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-diaria`} className={fieldLabel}>
            {isEmpreendimento ? "Diária base (R$)" : "Valor da Diária (R$) *"}
          </label>
          <input
            id={`${idPrefix}-diaria`}
            type="number"
            min="0"
            step="0.01"
            required={req && modalidade !== "AMBOS"}
            value={value.valorDiaria}
            onChange={(e) => set({ valorDiaria: e.target.value })}
            placeholder="Ex.: 850"
            className={fieldInput}
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-limpeza`} className={fieldLabel}>
            Taxa de Limpeza por Estadia (R$ — opcional)
          </label>
          <input
            id={`${idPrefix}-limpeza`}
            type="number"
            min="0"
            step="0.01"
            value={value.taxaLimpeza}
            onChange={(e) => set({ taxaLimpeza: e.target.value })}
            placeholder="Ex.: 200 (vazio = isenta)"
            className={fieldInput}
          />
        </div>
      </div>
    );
  }

  if (modalidade === "AMBOS") {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor={`${idPrefix}-venda`} className={fieldLabel}>Preço de Venda (R$)</label>
          <input id={`${idPrefix}-venda`} type="number" min="0" step="0.01" value={value.valorVenda} onChange={(e) => set({ valorVenda: e.target.value })} placeholder="Ex.: 850000" className={fieldInput} />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-diaria`} className={fieldLabel}>Diária Temporada (R$)</label>
          <input id={`${idPrefix}-diaria`} type="number" min="0" step="0.01" value={value.valorDiaria} onChange={(e) => set({ valorDiaria: e.target.value })} placeholder="Ex.: 950" className={fieldInput} />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-limpeza`} className={fieldLabel}>Taxa de Limpeza (R$)</label>
          <input id={`${idPrefix}-limpeza`} type="number" min="0" step="0.01" value={value.taxaLimpeza} onChange={(e) => set({ taxaLimpeza: e.target.value })} placeholder="Opcional" className={fieldInput} />
        </div>
      </div>
    );
  }

  // REPASSE
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor={`${idPrefix}-repasse`} className={fieldLabel}>
          {isEmpreendimento ? "Repasse / Ágio a partir de (R$)" : "Valor do Repasse / Ágio (R$) *"}
        </label>
        <input id={`${idPrefix}-repasse`} type="number" min="0" step="0.01" required={req} value={value.valorRepasse} onChange={(e) => set({ valorRepasse: e.target.value })} placeholder="Ex.: 95000" className={fieldInput} />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-saldo`} className={fieldLabel}>
          {isEmpreendimento ? "Saldo Devedor a Assumir (R$)" : "Saldo Devedor a Assumir (R$) *"}
        </label>
        <input id={`${idPrefix}-saldo`} type="number" min="0" step="0.01" required={req} value={value.saldoDevedor} onChange={(e) => set({ saldoDevedor: e.target.value })} placeholder="Ex.: 240000" className={fieldInput} />
      </div>
      {!isEmpreendimento && (
        <>
          <div>
            <label htmlFor={`${idPrefix}-entrada`} className={fieldLabel}>Entrada do Ágio (R$)</label>
            <input id={`${idPrefix}-entrada`} type="number" min="0" step="0.01" value={value.entradaRepasse} onChange={(e) => set({ entradaRepasse: e.target.value })} placeholder="Ex.: 30000" className={fieldInput} />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-parcelas-qtd`} className={fieldLabel}>Qtd. Parcelas do Ágio</label>
            <input id={`${idPrefix}-parcelas-qtd`} type="number" min="0" max="60" value={value.parcelasRepasse} onChange={(e) => set({ parcelasRepasse: e.target.value })} placeholder="Ex.: 12" className={fieldInput} />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-parcela`} className={fieldLabel}>Parcela do Financiamento (R$)</label>
            <input id={`${idPrefix}-parcela`} type="number" min="0" step="0.01" value={value.parcelaMensal} onChange={(e) => set({ parcelaMensal: e.target.value })} placeholder="Ex.: 1850" className={fieldInput} />
          </div>
          <div>
            <label htmlFor={`${idPrefix}-titular`} className={fieldLabel}>Titular Originário (Gaveta)</label>
            <input id={`${idPrefix}-titular`} type="text" value={value.titularOriginario} onChange={(e) => set({ titularOriginario: e.target.value })} placeholder="Nome do financista originário" className={fieldInput} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${idPrefix}-clausula`} className={fieldLabel}>Cláusula Contratual de Repasse</label>
            <textarea id={`${idPrefix}-clausula`} rows={2} value={value.clausulaRepasse} onChange={(e) => set({ clausulaRepasse: e.target.value })} className={fieldTextarea} />
          </div>
        </>
      )}
    </div>
  );
}
