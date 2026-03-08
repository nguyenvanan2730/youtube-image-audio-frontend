/**
 * Configuration components barrel export.
 *
 * Re-exports types, utilities, and schema for use throughout the app.
 */

// Types
export type {
  ConfigTabId,
  ConfigKey,
  ImagenProvider,
  TTSProvider,
  LLMProvider,
  ProviderType,
  FieldInputType,
  FieldDefinition,
  SelectOption,
  ProviderFieldDefinition,
  ValidationRule,
  ValidationError,
  ImagenConfigData,
  TTSConfigData,
  LLMConfigData,
  VideoConfigData,
  SubtitleConfigData,
  PipelineConfigData,
  CharacterData,
  ImagenConfigNested,
  AnyConfigData,
  TabFieldsDefinition,
  ConfigSchema,
  ConfigSummaryCardProps,
  ConfigEditModalProps,
  ConfigFormSectionProps,
  ProviderSelectorProps,
  CharacterSectionProps,
} from './types'

// Utilities
export {
  normalizeConfig,
  denormalizeConfig,
  getProviderDisplayName,
  getTabConfigType,
  formatConfigValue,
} from './utils'

// Components
export { ConfigFormSection } from './ConfigFormSection'
export { ProviderSelector } from './ProviderSelector'
export { CharacterSection } from './CharacterSection'
export { ConfigEditModal } from './ConfigEditModal'
export { ConfigSummaryCard } from './ConfigSummaryCard'
