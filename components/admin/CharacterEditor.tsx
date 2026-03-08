'use client'

import { useEffect, useMemo, useState } from 'react'

interface CharacterDefinition {
  name: string
  character: {
    basic_info: string
    face: string
    hair: string
    clothing: string
    signature_items: string
    body: string
    personality: string
  }
  style: string
  background: string
  no_text_constraint: string
  consistency: {
    required: string[]
    forbidden: string[]
  }
}

interface CharacterEditorProps {
  characters: unknown
  onChange: (characters: Record<string, any> | null) => void
}

export default function CharacterEditor({ characters, onChange }: CharacterEditorProps) {
  const normalizedCharacters = useMemo(() => {
    if (!characters) return null
    if (typeof characters === 'string') {
      try {
        const parsed = JSON.parse(characters)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, any>
        return null
      } catch {
        return null
      }
    }
    if (typeof characters === 'object' && !Array.isArray(characters)) return characters as Record<string, any>
    return null
  }, [characters])

  const characterKeys = useMemo(
    () => (normalizedCharacters ? Object.keys(normalizedCharacters) : []),
    [normalizedCharacters]
  )

  const [selectedKey, setSelectedKey] = useState<string | null>(characterKeys[0] || null)
  const [isAddingNew, setIsAddingNew] = useState(false)
  const [newCharacterKey, setNewCharacterKey] = useState('')

  useEffect(() => {
    if (!normalizedCharacters || characterKeys.length === 0) {
      if (selectedKey !== null) setSelectedKey(null)
      return
    }
    if (!selectedKey || !(selectedKey in normalizedCharacters)) {
      setSelectedKey(characterKeys[0] || null)
    }
  }, [characterKeys, normalizedCharacters, selectedKey])

  const currentCharacter =
    selectedKey && normalizedCharacters ? normalizedCharacters[selectedKey] : null

  function handleFieldChange(path: string[], value: any) {
    if (!selectedKey || !normalizedCharacters) return

    const newCharacters = { ...normalizedCharacters }
    let current: any = newCharacters[selectedKey]

    // Navigate to the nested field
    for (let i = 0; i < path.length - 1; i++) {
      if (!current[path[i]]) current[path[i]] = {}
      current = current[path[i]]
    }

    // Set the value
    current[path[path.length - 1]] = value

    onChange(newCharacters)
  }

  function handleAddCharacter() {
    if (!newCharacterKey.trim()) return

    const key = newCharacterKey.trim().toLowerCase().replace(/\s+/g, '_')
    const newCharacters = {
      ...(normalizedCharacters || {}),
      [key]: {
        name: newCharacterKey.trim(),
        character: {
          basic_info: '',
          face: '',
          hair: '',
          clothing: '',
          signature_items: '',
          body: '',
          personality: '',
        },
        style: '',
        background: '',
        no_text_constraint: '',
        consistency: {
          required: [],
          forbidden: [],
        },
      },
    }

    onChange(newCharacters)
    setSelectedKey(key)
    setIsAddingNew(false)
    setNewCharacterKey('')
  }

  function handleAddFirstCharacter() {
    const existing = normalizedCharacters || {}
    let keyBase = 'new_character'
    let key = keyBase
    let suffix = 1
    while (key in existing) {
      suffix += 1
      key = `${keyBase}_${suffix}`
    }

    const newCharacters = {
      ...existing,
      [key]: {
        name: 'New Character',
        character: {
          basic_info: '',
          face: '',
          hair: '',
          clothing: '',
          signature_items: '',
          body: '',
          personality: '',
        },
        style: '',
        background: '',
        no_text_constraint: '',
        consistency: {
          required: [],
          forbidden: [],
        },
      },
    }

    onChange(newCharacters)
    setSelectedKey(key)
    setIsAddingNew(false)
    setNewCharacterKey('')
  }

  function handleDeleteCharacter() {
    if (!selectedKey || !normalizedCharacters) return

    const newCharacters = { ...normalizedCharacters }
    delete newCharacters[selectedKey]

    const remainingKeys = Object.keys(newCharacters)
    setSelectedKey(remainingKeys.length > 0 ? remainingKeys[0] : null)
    onChange(remainingKeys.length > 0 ? newCharacters : null)
  }

  function handleArrayChange(path: string[], index: number, value: string, isAdd: boolean = false) {
    if (!selectedKey || !normalizedCharacters) return

    const newCharacters = { ...normalizedCharacters }
    let current: any = newCharacters[selectedKey]

    // Navigate to the array field
    for (const key of path) {
      if (!current[key]) current[key] = key === path[path.length - 1] ? [] : {}
      current = current[key]
    }

    if (isAdd) {
      current.push(value)
    } else if (value === '') {
      current.splice(index, 1)
    } else {
      current[index] = value
    }

    onChange(newCharacters)
  }

  if (!normalizedCharacters || characterKeys.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground mb-4">No characters defined</p>
        <button
          type="button"
          onClick={handleAddFirstCharacter}
          className="px-4 py-2 bg-primary text-foreground rounded-lg hover:bg-primary-dark"
        >
          + Add First Character
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Character Selector */}
      <div className="flex items-center gap-4">
        <select
          value={selectedKey || ''}
          onChange={(e) => setSelectedKey(e.target.value)}
          className="flex-1 px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
        >
          {characterKeys.map((key) => (
            <option key={key} value={key}>
              {normalizedCharacters?.[key]?.name || key}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setIsAddingNew(true)}
          className="px-4 py-2 bg-green-600 text-foreground rounded-lg hover:bg-green-700"
        >
          + Add
        </button>
        {characterKeys.length > 1 && (
          <button
            type="button"
            onClick={handleDeleteCharacter}
            className="px-4 py-2 bg-primary text-foreground rounded-lg hover:bg-primary-dark"
          >
            Delete
          </button>
        )}
      </div>

      {/* Add New Character Form */}
      {isAddingNew && (
        <div className="bg-primary/10 border border-primary/30 rounded-lg p-4">
          <h4 className="font-medium text-foreground mb-3">Add New Character</h4>
          <input
            type="text"
            value={newCharacterKey}
            onChange={(e) => setNewCharacterKey(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddCharacter()
              }
            }}
            placeholder="Character name (e.g., Linh, Stick)"
            className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg mb-3"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleAddCharacter}
              className="flex-1 px-4 py-2 bg-primary text-foreground rounded-lg hover:bg-primary-dark"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAddingNew(false)
                setNewCharacterKey('')
              }}
              className="flex-1 px-4 py-2 bg-border text-muted-foreground rounded-lg hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Character Form */}
      {currentCharacter && (
        <div className="space-y-6">
          {/* Character Key and Name */}
          <div className="bg-secondary rounded-lg p-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Character Key
                </label>
                <input
                  type="text"
                  value={selectedKey || ''}
                  disabled
                  className="w-full px-3 py-2 border border-border rounded-lg bg-muted text-foreground"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Display Name
                </label>
                <input
                  type="text"
                  value={currentCharacter.name || ''}
                  onChange={(e) => handleFieldChange(['name'], e.target.value)}
                  placeholder="e.g., リン, Stick Figure"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Character Details */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h4 className="font-semibold text-foreground mb-4">Character Details</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Basic Info
                </label>
                <textarea
                  value={currentCharacter.character?.basic_info || ''}
                  onChange={(e) => handleFieldChange(['character', 'basic_info'], e.target.value)}
                  rows={2}
                  placeholder="e.g., リン ― 日本にいるベトナム人女子実習生。二十五歳くらい。"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">Face</label>
                  <input
                    type="text"
                    value={currentCharacter.character?.face || ''}
                    onChange={(e) => handleFieldChange(['character', 'face'], e.target.value)}
                    placeholder="e.g., Oval face, small mouth"
                    className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">Hair</label>
                  <input
                    type="text"
                    value={currentCharacter.character?.hair || ''}
                    onChange={(e) => handleFieldChange(['character', 'hair'], e.target.value)}
                    placeholder="e.g., Shoulder-length black hair"
                    className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Clothing</label>
                <input
                  type="text"
                  value={currentCharacter.character?.clothing || ''}
                  onChange={(e) => handleFieldChange(['character', 'clothing'], e.target.value)}
                  placeholder="e.g., Light beige hoodie and simple shirt"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">Body</label>
                  <input
                    type="text"
                    value={currentCharacter.character?.body || ''}
                    onChange={(e) => handleFieldChange(['character', 'body'], e.target.value)}
                    placeholder="e.g., Slim and petite"
                    className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-muted-foreground mb-2">
                    Personality
                  </label>
                  <input
                    type="text"
                    value={currentCharacter.character?.personality || ''}
                    onChange={(e) => handleFieldChange(['character', 'personality'], e.target.value)}
                    placeholder="e.g., Serious, hardworking, positive"
                    className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Signature Items (Optional)
                </label>
                <input
                  type="text"
                  value={currentCharacter.character?.signature_items || ''}
                  onChange={(e) => handleFieldChange(['character', 'signature_items'], e.target.value)}
                  placeholder="e.g., Always carries a notebook"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Visual Style */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h4 className="font-semibold text-foreground mb-4">Visual Style</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Style</label>
                <textarea
                  value={currentCharacter.style || ''}
                  onChange={(e) => handleFieldChange(['style'], e.target.value)}
                  rows={3}
                  placeholder="e.g., Minimalist pastel doodle style with white, light gray, and beige tones"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">Background</label>
                <textarea
                  value={currentCharacter.background || ''}
                  onChange={(e) => handleFieldChange(['background'], e.target.value)}
                  rows={2}
                  placeholder="e.g., Daily life scenes reminiscent of Tokyo"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Text Constraint (Optional)
                </label>
                <input
                  type="text"
                  value={currentCharacter.no_text_constraint || ''}
                  onChange={(e) => handleFieldChange(['no_text_constraint'], e.target.value)}
                  placeholder="e.g., No text in images"
                  className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Consistency Rules */}
          <div className="bg-card rounded-lg border border-border p-6">
            <h4 className="font-semibold text-foreground mb-4">Consistency Rules</h4>

            {/* Required Elements */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Required Elements
              </label>
              {(currentCharacter.consistency?.required || []).map((item: string, index: number) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleArrayChange(['consistency', 'required'], index, e.target.value)}
                    placeholder="e.g., simple lines, calm aesthetic"
                    className="flex-1 px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => handleArrayChange(['consistency', 'required'], index, '')}
                    className="px-3 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => handleArrayChange(['consistency', 'required'], -1, '', true)}
                className="text-sm text-primary hover:text-primary"
              >
                + Add Required Element
              </button>
            </div>

            {/* Forbidden Elements */}
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-2">
                Forbidden Elements
              </label>
              {(currentCharacter.consistency?.forbidden || []).map((item: string, index: number) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleArrayChange(['consistency', 'forbidden'], index, e.target.value)}
                    placeholder="e.g., complex details, bright colors"
                    className="flex-1 px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => handleArrayChange(['consistency', 'forbidden'], index, '')}
                    className="px-3 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => handleArrayChange(['consistency', 'forbidden'], -1, '', true)}
                className="text-sm text-primary hover:text-primary"
              >
                + Add Forbidden Element
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
