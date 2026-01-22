/**
 * Type definitions for the Assistente de Dicas Panel.
 * Includes component states and tip data models.
 */

// =============================================================================
// Wizard Context Types (Slice 12)
// =============================================================================

/** Step ID string mapping for API */
export type WizardStepIdString =
  | 'identificacao'
  | 'classificacao'
  | 'caracteristicas'
  | 'parametros-cota'
  | 'taxas'
  | 'prazos'
  | 'classes'
  | 'revisao';

/** Wizard context for contextual tips */
export interface WizardContexto {
  etapa: number;              // 1-based for API
  etapaId: WizardStepIdString;
  tipoFundo?: string;
  classificacaoCvm?: string;
  publicoAlvo?: string;
  valoresFormulario: Record<string, unknown>;
}

/** Request DTO for obterDicasContextuais endpoint */
export interface DicasRequest {
  etapa: number;
  tipoFundo?: string;
  classificacaoCvm?: string;
  publicoAlvo?: string;
  contextoFormulario: Record<string, unknown>;
}

// =============================================================================
// Panel Component States
// =============================================================================

export type AssistentePanelState = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export interface AssistentePanelError {
  message: string;
  canRetry: boolean;
}

// =============================================================================
// Tip Data Models
// =============================================================================

/** Tipo de dica - determina o ícone e estilo visual */
export type TipoDica = 'referencia' | 'sugestao' | 'alerta' | 'informacao';

/** Fonte documental para a dica (regulatório, normativo, etc.) */
export interface FonteDica {
  documento: string;
  secao?: string;
  dataAtualizacao: string;
}

/** Dica individual com contexto e metadados */
export interface Dica {
  id: string;
  tipo: TipoDica;
  titulo: string;
  conteudo: string;       // Supports markdown
  fonte?: FonteDica;
  relevancia: number;     // 0-1, used for sorting
  camposRelacionados: string[];
}

/** Response do serviço de dicas */
export interface DicasResponse {
  dicas: Dica[];
  temMaisDicas: boolean;
  fonte?: 'claude' | 'static';  // Source of tips (AI or static fallback)
}

// =============================================================================
// Feedback Models (Slice 06)
// =============================================================================

/** Tipo de feedback do usuário */
export type FeedbackType = 'positive' | 'negative' | null;

/** Evento de feedback emitido pelo DicaCard */
export interface DicaFeedbackEvent {
  dicaId: string;
  feedback: FeedbackType;
}
