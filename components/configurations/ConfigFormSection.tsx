/**
 * ConfigFormSection component for grouping configuration form fields.
 *
 * Renders form controls for a list of field IDs, resolving each to its
 * FieldDefinition from PROVIDER_FIELDS. Supports text, number, select,
 * checkbox, and textarea input types. Optionally collapsible for
 * advanced sections.
 */

'use client'

import React, { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PROVIDER_FIELDS } from '@/lib/configSchema'
import { ProviderSelector } from './ProviderSelector'
import type { ConfigFormSectionProps } from './types'
import type { ProviderFieldDefinition } from './types'

// ============================================================================
// Provider/Model Field Detection Helpers
// ============================================================================

/**
 * Checks if field ID is a provider field
 * Matches: imagen_provider, tts_provider, llm_provider
 */
function isProviderField(fieldId: string): boolean {
  return fieldId.endsWith('_provider')
}

/**
 * Checks if field ID is a model field
 * Matches: imagen_model, tts_model_id, llm_model
 */
function isModelField(fieldId: string): boolean {
  return fieldId.endsWith('_model') || fieldId.endsWith('_model_id')
}

/**
 * Finds provider and model field IDs from field list
 * Returns { provider: 'llm_provider', model: 'llm_model' } or nulls if not found
 */
function findProviderModelPair(
  fieldIds: readonly string[]
): { provider: string | null; model: string | null } {
  const provider = fieldIds.find(isProviderField) ?? null
  const model = fieldIds.find(isModelField) ?? null
  return { provider, model }
}

/**
 * Gets the form data key for a field ID
 * Example: 'imagen_provider' -> 'provider', 'tts_model_id' -> 'model_id'
 */
function getFieldKey(fieldId: string): string {
  const field = PROVIDER_FIELDS[fieldId]
  return field?.key ?? fieldId
}

// ============================================================================
// Field Renderer
// ============================================================================

interface FieldRendererProps {
  readonly fieldId: string
  readonly field: ProviderFieldDefinition
  readonly value: unknown
  readonly error?: string
  readonly onFieldChange: (fieldId: string, value: unknown) => void
}

function FieldRenderer({
  fieldId,
  field,
  value,
  error,
  onFieldChange,
}: FieldRendererProps) {
  const resolvedValue =
    value !== undefined && value !== null ? value : field.defaultValue

  return (
    <div className="space-y-1.5" data-testid={`field-${fieldId}`}>
      <Label htmlFor={fieldId}>{field.label}</Label>

      {field.type === 'text' && (
        <Input
          id={fieldId}
          type="text"
          value={String(resolvedValue ?? '')}
          placeholder={field.placeholder}
          onChange={(e) => onFieldChange(fieldId, e.target.value)}
        />
      )}

      {field.type === 'number' && (
        <Input
          id={fieldId}
          type="number"
          value={resolvedValue === '' ? '' : Number(resolvedValue)}
          min={field.min}
          max={field.max}
          step={field.step}
          onChange={(e) => {
            const numVal =
              e.target.value === '' ? '' : Number(e.target.value)
            onFieldChange(fieldId, numVal)
          }}
        />
      )}

      {field.type === 'select' && (
        <Select
          value={String(resolvedValue ?? '')}
          onValueChange={(val) => onFieldChange(fieldId, val)}
        >
          <SelectTrigger id={fieldId}>
            <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {field.type === 'checkbox' && (
        <div className="flex items-center gap-2">
          <Checkbox
            id={fieldId}
            checked={Boolean(resolvedValue)}
            onCheckedChange={(checked) =>
              onFieldChange(fieldId, Boolean(checked))
            }
          />
        </div>
      )}

      {field.type === 'textarea' && (
        <Textarea
          id={fieldId}
          value={String(resolvedValue ?? '')}
          placeholder={field.placeholder}
          onChange={(e) => onFieldChange(fieldId, e.target.value)}
        />
      )}

      {field.description && (
        <p className="text-xs text-muted-foreground">{field.description}</p>
      )}

      {error && (
        <p className="text-xs text-destructive" data-testid={`error-${fieldId}`}>
          {error}
        </p>
      )}
    </div>
  )
}

// ============================================================================
// ConfigFormSection
// ============================================================================

export function ConfigFormSection({
  tabId,
  title,
  description,
  fieldIds,
  formData,
  onFieldChange,
  errors,
  collapsible = false,
  defaultExpanded = true,
}: ConfigFormSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  // Find provider/model pair
  const { provider: providerFieldId, model: modelFieldId } = findProviderModelPair(fieldIds)

  // Filter out provider/model from regular field rendering
  const regularFieldIds = fieldIds.filter(
    (id) => id !== providerFieldId && id !== modelFieldId
  )

  const resolvedFields = regularFieldIds
    .map((id) => {
      const field = PROVIDER_FIELDS[id]
      return field ? { id, field } : null
    })
    .filter(
      (entry): entry is { id: string; field: ProviderFieldDefinition } =>
        entry !== null
    )

  function getFieldValue(field: ProviderFieldDefinition): unknown {
    return formData[field.key]
  }

  // For TTS, explicitly extract voice_id for ProviderSelector
  const voiceId = tabId === 'tts' ? (formData['voice_id'] as string | undefined) : undefined

  const content = (
    <div className="space-y-4">
      {/* Render ProviderSelector if provider+model fields exist */}
      {providerFieldId && modelFieldId && (
        <ProviderSelector
          tabId={tabId}
          provider={String(formData[getFieldKey(providerFieldId)] ?? '')}
          model={String(formData[getFieldKey(modelFieldId)] ?? '')}
          voiceId={voiceId}
          onProviderChange={(value) => onFieldChange(providerFieldId, value)}
          onModelChange={(value) => onFieldChange(modelFieldId, value)}
          onVoiceChange={tabId === 'tts' ? (value) => onFieldChange('tts_voice_id', value) : undefined}
          errors={{
            provider: errors?.[providerFieldId] ?? '',
            model: errors?.[modelFieldId] ?? '',
          }}
        />
      )}

      {/* Render regular fields */}
      {resolvedFields.map(({ id, field }) => (
        <FieldRenderer
          key={id}
          fieldId={id}
          field={field}
          value={getFieldValue(field)}
          error={errors?.[id]}
          onFieldChange={onFieldChange}
        />
      ))}
    </div>
  )

  if (collapsible) {
    return (
      <div data-testid="form-section">
        <button
          type="button"
          className="flex w-full items-center justify-between py-2 font-medium"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {title}
          <span className="text-xs text-muted-foreground">
            {expanded ? 'Collapse' : 'Expand'}
          </span>
        </button>
        {description && (
          <p
            className="text-sm text-muted-foreground mb-2"
            data-testid="section-description"
          >
            {description}
          </p>
        )}
        {expanded && content}
      </div>
    )
  }

  return (
    <div data-testid="form-section">
      <h3 className="text-base font-medium mb-2">{title}</h3>
      {description && (
        <p
          className="text-sm text-muted-foreground mb-4"
          data-testid="section-description"
        >
          {description}
        </p>
      )}
      {content}
    </div>
  )
}
