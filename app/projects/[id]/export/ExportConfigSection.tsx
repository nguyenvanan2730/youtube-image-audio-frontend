/**
 * ExportConfigSection component for the Export tab.
 *
 * Integrates ConfigSummaryCard and ConfigEditModal to provide
 * a complete video/export configuration viewing and editing experience.
 *
 * Responsibilities:
 * - Display current video config in a summary card
 * - Open edit modal on user action
 * - Validate and save changes via API
 * - Handle success/error states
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

interface ExportConfigSectionProps {
  readonly project: Project
  readonly onProjectUpdate: (updatedProject: Project) => void
}

// ============================================================================
// ExportConfigSection
// ============================================================================

export function ExportConfigSection({
  project,
  onProjectUpdate,
}: ExportConfigSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const configVideo = project.config_video as AnyConfigData | null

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
          config_video: formData as Project['config_video'],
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
        Video Configuration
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
        tabId="video"
        label="Video Export"
        config={configVideo}
        onEdit={handleOpenModal}
      />

      <ConfigEditModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        tabId="video"
        config={configVideo}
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
