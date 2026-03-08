/**
 * ConfigEditModal component for editing configuration settings.
 *
 * Wraps a Dialog with a form that:
 * - Pre-populates values from config data (normalizing nested formats)
 * - Validates field values using configSchema validation rules
 * - Denormalizes back to original format on save
 * - Displays error/success states
 */

'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ConfigFormSection } from './ConfigFormSection'
import { normalizeConfig, denormalizeConfig } from './utils'
import {
  TAB_FIELDS,
  PROVIDER_FIELDS,
  validateConfigField,
} from '@/lib/configSchema'
import type { ConfigEditModalProps, ConfigTabId } from './types'

// ============================================================================
// Helpers
// ============================================================================

const TAB_DISPLAY_NAMES: Readonly<Record<string, string>> = {
  imagen: 'Imagen Settings',
  tts: 'TTS Settings',
  script: 'Script LLM Settings',
  scenes: 'Scenes LLM Settings',
  subtitle: 'Subtitle Settings',
  video: 'Video Settings',
  pipeline: 'Pipeline Settings',
}

/**
 * Gets all field IDs for a tab, combining common and provider-specific fields.
 */
function getAllFieldIdsForTab(
  tabId: ConfigTabId,
  provider?: string
): ReadonlyArray<string> {
  const tabDef = TAB_FIELDS[tabId]
  if (!tabDef) {
    return []
  }

  const commonFields = [...tabDef.common]

  if (tabDef.providerSpecific && provider) {
    const specificFields = tabDef.providerSpecific[provider]
    if (specificFields) {
      return [...commonFields, ...specificFields]
    }
  }

  return commonFields
}

/**
 * Build initial form data from config (normalized) and field defaults.
 */
function buildFormData(
  config: Record<string, unknown>,
  fieldIds: ReadonlyArray<string>,
  tabId?: string
): Record<string, unknown> {
  const data: Record<string, unknown> = {}

  for (const fieldId of fieldIds) {
    const field = PROVIDER_FIELDS[fieldId]
    if (!field) {
      continue
    }
    const configValue = config[field.key]
    data[field.key] =
      configValue !== undefined ? configValue : field.defaultValue
  }

  // For TTS, always include voice_id even if not in fieldIds
  if (tabId === 'tts' && config['voice_id'] !== undefined) {
    data['voice_id'] = config['voice_id']
  }

  return data
}

/**
 * Validates all fields and returns error map.
 */
function validateAllFields(
  formData: Record<string, unknown>,
  fieldIds: ReadonlyArray<string>
): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const fieldId of fieldIds) {
    const field = PROVIDER_FIELDS[fieldId]
    if (!field) {
      continue
    }
    const value = formData[field.key]
    const error = validateConfigField(fieldId, value)
    if (error) {
      errors[fieldId] = error
    }
  }

  return errors
}

// ============================================================================
// ConfigEditModal
// ============================================================================

export function ConfigEditModal({
  isOpen,
  onClose,
  tabId,
  config,
  onSave,
}: ConfigEditModalProps) {
  const normalizedConfig = normalizeConfig(config)
  const currentProvider =
    typeof normalizedConfig.provider === 'string'
      ? normalizedConfig.provider
      : undefined

  const fieldIds = getAllFieldIdsForTab(tabId, currentProvider)

  const [formData, setFormData] = useState<Record<string, unknown>>(() =>
    buildFormData(normalizedConfig, fieldIds, tabId)
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  // Reset form when config/tab changes
  useEffect(() => {
    if (isOpen) {
      const normalized = normalizeConfig(config)
      const provider =
        typeof normalized.provider === 'string'
          ? normalized.provider
          : undefined
      const ids = getAllFieldIdsForTab(tabId, provider)
      setFormData(buildFormData(normalized, ids, tabId))
      setErrors({})
      setSaving(false)
    }
  }, [isOpen, config, tabId])

  const handleFieldChange = useCallback(
    (fieldId: string, value: unknown) => {
      const field = PROVIDER_FIELDS[fieldId]
      if (!field) {
        return
      }

      setFormData((prev) => ({
        ...prev,
        [field.key]: value,
      }))

      // Clear error for this field when it changes
      setErrors((prev) => {
        if (!prev[fieldId]) {
          return prev
        }
        const next = { ...prev }
        delete next[fieldId]
        return next
      })
    },
    []
  )

  const handleSave = useCallback(() => {
    const provider =
      typeof formData.provider === 'string'
        ? formData.provider
        : currentProvider
    const currentFieldIds = getAllFieldIdsForTab(tabId, provider)
    const validationErrors = validateAllFields(formData, currentFieldIds)

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    setSaving(true)

    // Denormalize back to original format for saving
    const outputConfig = denormalizeConfig(formData, config)
    onSave(outputConfig)
  }, [formData, tabId, currentProvider, config, onSave])

  const displayName = TAB_DISPLAY_NAMES[tabId] ?? 'Settings'

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit {displayName}</DialogTitle>
          <DialogDescription>
            Modify the configuration settings below.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <ConfigFormSection
            tabId={tabId}
            title={displayName}
            fieldIds={fieldIds as string[]}
            formData={formData}
            onFieldChange={handleFieldChange}
            errors={errors}
          />
        </div>

        {Object.keys(errors).length > 0 && (
          <div role="alert" className="text-sm text-destructive">
            <p>Please fix the validation errors above before saving.</p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
