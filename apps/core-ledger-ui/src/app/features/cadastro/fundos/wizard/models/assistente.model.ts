/**
 * Type definitions for the Assistente de Dicas Panel.
 * Includes component states and tip data models.
 */

// =============================================================================
// Panel Component States
// =============================================================================

export type AssistentePanelState = 'loading' | 'success' | 'empty' | 'error';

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
