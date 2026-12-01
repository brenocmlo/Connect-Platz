"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  MoreVertical,
  Eye,
  Globe,
  MessageSquare,
  Share2,
  Trash2,
  Check,
  FileText,
  Image as ImageIcon,
  Pencil,
  Sparkles,
} from "lucide-react";
import {
  buildPropertyCaptureUrl,
  buildPropertyPublicPageUrl,
} from "@/lib/tracking/captureLinks";
import { copyText } from "./propertyFicha";

interface PropertyMenuProps {
  propertyId: string;
  propertyName: string;
  propertySlug?: string;
  isNaLanding: boolean;
  onOpenDetails: () => void;
  onOpenEdit?: () => void;
  onOpenPublishModal: () => void;
  onOpenMaterials?: () => void;
  onOpenEditImage?: () => void;
  onDelete?: () => void;
  onPermanentDelete?: () => void;
}

export function PropertyMenu({
  propertyId,
  propertyName,
  propertySlug,
  isNaLanding,
  onOpenDetails,
  onOpenEdit,
  onOpenPublishModal,
  onOpenMaterials,
  onOpenEditImage,
  onDelete,
  onPermanentDelete,
}: PropertyMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedPublic, setCopiedPublic] = useState(false);
  const [copiedBoost, setCopiedBoost] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleCopyPublicLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = buildPropertyPublicPageUrl(window.location.origin, propertySlug);
    await copyText(url);
    setCopiedPublic(true);
    setTimeout(() => {
      setCopiedPublic(false);
      setIsOpen(false);
    }, 1500);
  };

  const handleCopyBoostLink = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = buildPropertyCaptureUrl(window.location.origin, {
      id: propertyId,
      slug: propertySlug,
      nome: propertyName,
    });
    await copyText(url);
    setCopiedBoost(true);
    setTimeout(() => {
      setCopiedBoost(false);
      setIsOpen(false);
    }, 1500);
  };

  const handleOpenWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = isNaLanding
      ? buildPropertyPublicPageUrl(window.location.origin, propertySlug)
      : buildPropertyCaptureUrl(window.location.origin, {
          id: propertyId,
          slug: propertySlug,
          nome: propertyName,
        });
    const text = encodeURIComponent(
      `Olá! Segue informações sobre o empreendimento "${propertyName}":\n${link}`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
    setIsOpen(false);
  };

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        aria-label="Opções do empreendimento"
        className="w-8 h-8 rounded-lg bg-connect-blue text-white shadow-md flex items-center justify-center hover:bg-connect-blue/90 hover:scale-105 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-connect-blue"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-56 rounded-xl bg-card border border-border shadow-xl py-1.5 z-50 text-xs font-medium animate-fadeIn">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
              onOpenDetails();
            }}
            className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
          >
            <Eye className="w-4 h-4 text-connect-blue group-hover:text-white" />
            <span>Ver Ficha / Detalhes</span>
          </button>

          {onOpenEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onOpenEdit();
              }}
              className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
            >
              <Pencil className="w-4 h-4 text-connect-blue group-hover:text-white" />
              <span>Editar Dados do Imóvel</span>
            </button>
          )}

          {onOpenEditImage && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onOpenEditImage();
              }}
              className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
            >
              <ImageIcon className="w-4 h-4 text-platz-gold group-hover:text-white" />
              <span>Alterar Foto / Capa</span>
            </button>
          )}

          {onOpenMaterials && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
                onOpenMaterials();
              }}
              className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
            >
              <FileText className="w-4 h-4 text-connect-blue group-hover:text-white" />
              <span>Materiais & Anexos (PDF)</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
              onOpenPublishModal();
            }}
            className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
          >
            <Globe className="w-4 h-4 text-emerald-500" />
            <span>{isNaLanding ? "Links & Vitrine" : "Subir na Landing / Links"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyBoostLink}
            className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
          >
            {copiedBoost ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Sparkles className="w-4 h-4 text-platz-gold" />
            )}
            <span>{copiedBoost ? "Link IG Copiado!" : "Link Impulsionar (Instagram)"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyPublicLink}
            className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
          >
            {copiedPublic ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Share2 className="w-4 h-4 text-muted-foreground" />
            )}
            <span>{copiedPublic ? "Link Copiado!" : "Copiar Link da Ficha"}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenWhatsApp}
            className="w-full text-left px-3 py-2 text-foreground hover:bg-connect-blue hover:text-white flex items-center gap-2.5 transition-colors"
          >
            <MessageSquare className="w-4 h-4 text-emerald-500" />
            <span>Enviar no WhatsApp</span>
          </button>

          {(onDelete || onPermanentDelete) && (
            <div className="border-t border-border mt-1 pt-1 space-y-0.5">
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                    onDelete();
                  }}
                  className="w-full text-left px-3 py-1.5 text-muted-foreground hover:bg-muted flex items-center gap-2 transition-colors text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Desativar / Remover</span>
                </button>
              )}
              {onPermanentDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                    onPermanentDelete();
                  }}
                  className="w-full text-left px-3 py-1.5 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white flex items-center gap-2 transition-colors font-bold text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Apagar Definitivamente</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
