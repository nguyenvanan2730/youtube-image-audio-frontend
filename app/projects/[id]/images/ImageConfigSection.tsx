/**
 * ImageConfigSection component for the Images tab.
 *
 * Integrates ConfigSummaryCard and ConfigEditModal to provide
 * a complete configuration viewing and editing experience.
 *
 * Responsibilities:
 * - Display current imagen config in a summary card
 * - Open edit modal on user action
 * - Validate and save changes via API
 * - Handle success/error states
 * - Support both flat and nested config formats
 */

'use client'

import React, { useState, useCallback } from 'react'
import { ConfigSummaryCard } from '@/components/configurations/ConfigSummaryCard'
import { ConfigEditModal } from '@/components/configurations/ConfigEditModal'
import { denormalizeConfig } from '@/components/configurations/utils'
import { updateProject, type Project } from '@/lib/api'
import type { AnyConfigData } from '@/components/configurations/types'

// ============================================================================
// Props
// ============================================================================

interface ImageConfigSectionProps {
  readonly project: Project
  readonly onProjectUpdate: (updatedProject: Project) => void
}

// ============================================================================
// ImageConfigSection
// ============================================================================

export function ImageConfigSection({
  project,
  onProjectUpdate,
}: ImageConfigSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const configImagen = project.config_imagen as AnyConfigData | null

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
          config_imagen: formData as unknown as Project['config_imagen'],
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
        Image Configuration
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
        tabId="imagen"
        label="Image Generation"
        config={configImagen}
        onEdit={handleOpenModal}
      />

      <ConfigEditModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        tabId="imagen"
        config={configImagen}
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
