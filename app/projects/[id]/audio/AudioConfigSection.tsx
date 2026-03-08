/**
 * AudioConfigSection component for the Audio tab.
 *
 * Integrates ConfigSummaryCard and ConfigEditModal to provide
 * a complete TTS configuration viewing and editing experience.
 *
 * Responsibilities:
 * - Display current TTS config in a summary card
 * - Open edit modal on user action
 * - Validate and save changes via API
 * - Handle success/error states
 * - Support both flat and nested config formats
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

interface AudioConfigSectionProps {
  readonly project: Project
  readonly onProjectUpdate: (updatedProject: Project) => void
}

// ============================================================================
// AudioConfigSection
// ============================================================================

export function AudioConfigSection({
  project,
  onProjectUpdate,
}: AudioConfigSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const configTts = project.config_tts as AnyConfigData | null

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
          config_tts: formData as unknown as Project['config_tts'],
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
        Audio Configuration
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
        tabId="tts"
        label="Text-to-Speech"
        config={configTts}
        onEdit={handleOpenModal}
      />

      <ConfigEditModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        tabId="tts"
        config={configTts}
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
