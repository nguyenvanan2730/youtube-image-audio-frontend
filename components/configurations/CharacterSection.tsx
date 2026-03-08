/**
 * CharacterSection component for displaying character reference data.
 *
 * Shows character name, description, reference images gallery,
 * and a link to Channel Settings for editing.
 * Handles null/undefined character gracefully with a fallback state.
 */

import React from 'react'
import type { CharacterSectionProps } from './types'

export function CharacterSection({
  character,
  channelId,
}: CharacterSectionProps) {
  const settingsHref = `/channels/${channelId}/settings`

  if (!character) {
    return (
      <div data-testid="character-section-empty">
        <p className="text-muted-foreground">No character configured</p>
        <a
          href={settingsHref}
          className="text-sm text-primary hover:underline mt-2 inline-block"
        >
          Channel Settings
        </a>
      </div>
    )
  }

  const images = character.reference_images ?? []

  return (
    <div data-testid="character-section">
      <div className="mb-4">
        <h3 className="text-lg font-semibold">{character.name}</h3>
        {character.description && (
          <p
            className="text-sm text-muted-foreground mt-1"
            data-testid="character-description"
          >
            {character.description}
          </p>
        )}
      </div>

      <div className="mb-4">
        {images.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {images.map((src, index) => (
              <img
                key={`${character.key}-ref-${index}`}
                src={src}
                alt={`${character.name} reference ${index + 1}`}
                className="rounded-md object-cover w-full aspect-square"
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No reference images available
          </p>
        )}
      </div>

      <a
        href={settingsHref}
        className="text-sm text-primary hover:underline"
      >
        Channel Settings
      </a>
    </div>
  )
}
