/**
 * Wizard de Cadastro de Fundo - Modelos TypeScript
 */

import { SaveStatus } from './persistence.model';

// IDs dos passos do wizard (1-11)
export type WizardStepId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

// Tipos de condição para steps condicionais
export type StepCondition = 'fidc';

// Estados visuais do passo
// 'actionable' = próximo passo disponível (current step is valid, this is next in sequence)
export type StepStatus = 'pending' | 'current' | 'completed' | 'error' | 'actionable';

/**
 * Configuração de um passo do wizard
 */
export interface WizardStepConfig {
  id: WizardStepId;
  key: string;
  label: string;
  shortLabel: string;  // 6 caracteres max para display terminal
  icon: string;        // Bootstrap icon class
  descricao: string;   // Texto de ajuda/tooltip
  conditional?: StepCondition; // Se definido, step é condicional
}

/**
 * Info de campo inválido para debug
 */
export interface InvalidFieldInfo {
  field: string;
  errors: string[];
}

/**
 * Estado de validação de um passo
 */
export interface StepValidation {
  isValid: boolean;
  isDirty: boolean;
  errors: string[];
  invalidFields?: InvalidFieldInfo[];
}

/**
 * Estado completo do wizard
 */
export interface WizardState {
  currentStep: WizardStepId;
  stepData: Record<string, unknown>;
  stepValidation: Record<WizardStepId, StepValidation>;
  completedSteps: Set<WizardStepId>;
  isSubmitting: boolean;
  submitError: string | null;
  isDirty: boolean;
  // Persistence state
  draftId: string | null;
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
  /**
   * Version counter that increments when bulk data is loaded (e.g., draft restoration).
   * Step components watch this to know when to re-load their forms from store.
   */
  dataVersion: number;
}

/**
 * Configuração dos 11 passos do wizard (PT-BR)
 * Step 8 (Parâmetros FIDC) é condicional - só aparece para fundos FIDC/FIDC_NP
 */
export const WIZARD_STEPS: WizardStepConfig[] = [
  {
    id: 1,
    key: 'identificacao',
    label: 'Identificação',
    shortLabel: 'IDENT',
    icon: 'bi-card-heading',
    descricao: 'Dados básicos do fundo (CNPJ, nome, administrador)',
  },
  {
    id: 2,
    key: 'classificacao',
    label: 'Classificação',
    shortLabel: 'CLASS',
    icon: 'bi-tags',
    descricao: 'Classificação ANBIMA e CVM',
  },
  {
    id: 3,
    key: 'caracteristicas',
    label: 'Características',
    shortLabel: 'CARAC',
    icon: 'bi-sliders',
    descricao: 'Características operacionais do fundo',
  },
  {
    id: 4,
    key: 'parametrosCota',
    label: 'Parâmetros de Cota',
    shortLabel: 'COTA',
    icon: 'bi-calculator',
    descricao: 'Configuração de cálculo de cota',
  },
  {
    id: 5,
    key: 'taxas',
    label: 'Taxas',
    shortLabel: 'TAXAS',
    icon: 'bi-percent',
    descricao: 'Taxas de administração, performance e custódia',
  },
  {
    id: 6,
    key: 'prazos',
    label: 'Prazos',
    shortLabel: 'PRAZO',
    icon: 'bi-calendar-event',
    descricao: 'Prazos de cotização, liquidação e carência',
  },
  {
    id: 7,
    key: 'classes',
    label: 'Classes',
    shortLabel: 'CLASSE',
    icon: 'bi-layers',
    descricao: 'Classes de cotas CVM 175',
  },
  {
    id: 8,
    key: 'parametrosFidc',
    label: 'Parâmetros FIDC',
    shortLabel: 'FIDC',
    icon: 'bi-bank2',
    descricao: 'Configuração específica de FIDC',
    conditional: 'fidc',
  },
  {
    id: 9,
    key: 'vinculos',
    label: 'Vínculos',
    shortLabel: 'VINC',
    icon: 'bi-link-45deg',
    descricao: 'Vínculos com outros fundos (master/feeder)',
  },
  {
    id: 10,
    key: 'documentos',
    label: 'Documentos',
    shortLabel: 'DOCS',
    icon: 'bi-file-earmark-text',
    descricao: 'Upload de regulamento e documentos',
  },
  {
    id: 11,
    key: 'revisao',
    label: 'Revisão',
    shortLabel: 'REVIS',
    icon: 'bi-check2-all',
    descricao: 'Revisão final e submissão',
  },
];

/**
 * DTOs para API do Wizard
 */

// Request para criação de fundo via wizard
export interface FundoWizardRequest {
  identificacao: Record<string, unknown>;
  classificacao: Record<string, unknown>;
  caracteristicas: Record<string, unknown>;
  parametrosCota: Record<string, unknown>;
  taxas: unknown[];
  prazos: unknown[];
  classes: unknown[];
  vinculos: unknown[];
  documentos: unknown[];
}

// Response da criação do fundo
export interface FundoWizardResponse {
  id: number;
  status: string;
  progresso: number;
  mensagem?: string;
  createdAt: string;
}

// Response do endpoint de progresso
export interface FundoProgressoResponse {
  fundoId: number;
  progresso: number;
  stepsConcluidos: number;
  totalSteps: number;
}
