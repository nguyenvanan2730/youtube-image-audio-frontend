/**
 * ScenesConfigSection component for the Scenes tab.
 *
 * Integrates ConfigSummaryCard and ConfigEditModal to provide
 * a complete LLM configuration viewing and editing experience
 * for scene generation settings.
 *
 * Responsibilities:
 * - Display current LLM config in a summary card
 * - Open edit modal on user action
 * - Validate and save changes via API
 * - Handle success/error states
 * - Support both flat and nested config formats
 *
 * Note: Scenes and Script tabs share the same config_llm field
 * but use different tabId ("scenes" vs "script") for UI context.
 */

'use client'

import React, { useState, useCallback } from 'react'
import { ConfigSummaryCard } from '@/components/configurations/ConfigSummaryCard'
import { ConfigEditModal } from '@/components/configurations/ConfigEditModal'
import { updateProject, type Project } from '@/lib/api'
import type { AnyConfigData } from '@/components/configurations/types'

// ============================================================================
// Props
// ============================================================================

interface ScenesConfigSectionProps {
  readonly project: Project
  readonly onProjectUpdate: (updatedProject: Project) => void
}

// ============================================================================
// ScenesConfigSection
// ============================================================================

export function ScenesConfigSection({
  project,
  onProjectUpdate,
}: ScenesConfigSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const configLlm = project.config_llm as AnyConfigData | null

  const handleOpenModal = useCallback(() => {
    setErrorMessage(null)
    setSuccessMessage(null)
    setIsModalOpen(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false)
  }, [])

  const handleSave = useCallback(
    async (formData: AnyConfigData) => {
      setErrorMessage(null)
      setSuccessMessage(null)

      try {
        const updatedProject = await updateProject(project.id, {
          config_llm: formData as unknown as Project['config_llm'],
        })

        onProjectUpdate(updatedProject)
        setIsModalOpen(false)
        setSuccessMessage('Configuration saved successfully')

        // Clear success message after 3 seconds
        setTimeout(() => setSuccessMessage(null), 3000)
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to save configuration'
        setErrorMessage(message)
        // Keep modal open on error so user can retry
      }
    },
    [project.id, onProjectUpdate]
  )

  return (
    <div>
      <h3 className="text-sm font-medium text-muted-foreground mb-2">
        Scenes Configuration
      </h3>

      {successMessage && (
        <div className="text-sm text-emerald-400 mb-2" data-testid="config-success">
          {successMessage}
        </div>
      )}

      {errorMessage && !isModalOpen && (
        <div className="text-sm text-destructive mb-2" data-testid="config-error">
          {errorMessage}
        </div>
      )}

      <ConfigSummaryCard
        tabId="scenes"
        label="Scenes LLM"
        config={configLlm}
        onEdit={handleOpenModal}
      />

      <ConfigEditModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        tabId="scenes"
        config={configLlm}
        onSave={handleSave}
      />

      {isModalOpen && errorMessage && (
        <div className="sr-only" role="alert">
          {errorMessage}
        </div>
      )}
    </div>
  )
}
