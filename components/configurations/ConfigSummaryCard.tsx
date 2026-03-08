/**
 * ConfigSummaryCard component for displaying a read-only summary of
 * configuration settings.
 *
 * Shows key configuration fields in a compact card format with an
 * edit button. Normalizes nested (legacy) config formats transparently.
 *
 * Used on tab pages (Images, Audio, etc.) to give users a quick
 * overview of their current configuration.
 */

import React from 'react'
import { Button } from '@/components/ui/button'
import { normalizeConfig, formatConfigValue, getProviderDisplayName } from './utils'
import { PROVIDER_FIELDS, TAB_FIELDS } from '@/lib/configSchema'
import type { ConfigSummaryCardProps } from './types'

// ============================================================================
// Summary Field Definition
// ============================================================================

interface SummaryField {
  readonly label: string
  readonly key: string
  readonly formatAs?: 'provider' | 'boolean' | 'default'
}

// ============================================================================
// Tab Summary Fields
// ============================================================================

/**
 * Defines which fields to show in the summary card for each tab.
 * The order here determines display order.
 */
const TAB_SUMMARY_FIELDS: Readonly<Record<string, ReadonlyArray<SummaryField>>> = {
  imagen: [
    { label: 'Provider', key: 'provider', formatAs: 'provider' },
    { label: 'Model', key: 'model' },
    { label: 'Aspect Ratio', key: 'aspect_ratio' },
    { label: 'Seed Base', key: 'seed_base' },
    { label: 'Seed Lock', key: 'use_index_as_seed', formatAs: 'boolean' },
    { label: 'Safety Filter', key: 'safety_filter_level' },
  ],
  tts: [
    { label: 'Provider', key: 'provider', formatAs: 'provider' },
    { label: 'Model', key: 'model_id' },
    { label: 'Voice ID', key: 'voice_id' },
    { label: 'Language', key: 'language_code' },
    { label: 'Stability', key: 'stability' },
    { label: 'Output Format', key: 'output_format' },
  ],
  script: [
    { label: 'Provider', key: 'provider', formatAs: 'provider' },
    { label: 'Model', key: 'model' },
    { label: 'Temperature', key: 'temperature' },
    { label: 'Max Tokens', key: 'max_tokens' },
  ],
  scenes: [
    { label: 'Provider', key: 'provider', formatAs: 'provider' },
    { label: 'Model', key: 'model' },
    { label: 'Temperature', key: 'temperature' },
    { label: 'Max Tokens', key: 'max_tokens' },
  ],
  video: [
    { label: 'FPS', key: 'fps' },
    { label: 'Resolution', key: 'resolution' },
    { label: 'Transition', key: 'transition' },
    { label: 'Background Volume', key: 'background_volume' },
    { label: 'Format', key: 'format' },
  ],
  subtitle: [
    { label: 'Whisper Model', key: 'whisper_model' },
    { label: 'Language', key: 'language' },
    { label: 'Min Pause', key: 'min_pause' },
    { label: 'Max Chars/Line', key: 'max_chars_per_line' },
  ],
  pipeline: [
    { label: 'Steps', key: 'all_steps' },
  ],
}

// ============================================================================
// Format Helpers
// ============================================================================

function formatFieldValue(
  value: unknown,
  formatAs?: 'provider' | 'boolean' | 'default'
): string {
  if (value === null || value === undefined) {
    return 'Not set'
  }

  if (formatAs === 'provider' && typeof value === 'string') {
    return getProviderDisplayName(value)
  }

  if (formatAs === 'boolean') {
    return value ? 'Yes' : 'No'
  }

  return formatConfigValue(value)
}

// ============================================================================
// ConfigSummaryCard
// ============================================================================

export function ConfigSummaryCard({
  tabId,
  label,
  config,
  onEdit,
}: ConfigSummaryCardProps) {
  const normalized = normalizeConfig(config)
  const summaryFields = TAB_SUMMARY_FIELDS[tabId] ?? []

  return (
    <div
      className="bg-card rounded-lg border border-border p-4 mb-4"
      data-testid="config-summary-card"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-foreground">{label}</h3>
        <Button variant="outline" size="sm" onClick={onEdit}>
          Edit
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2">
        {summaryFields.map((field) => {
          const value = normalized[field.key]
          const displayValue = formatFieldValue(value, field.formatAs)

          return (
            <div key={field.key} className="min-w-0">
              <p className="text-xs text-muted-foreground truncate">
                {field.label}
              </p>
              <p className="text-sm text-foreground font-medium truncate">
                {displayValue}
              </p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
