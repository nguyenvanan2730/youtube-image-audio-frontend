'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  getSupportedOptions,
  updateSupportedOptions,
  SupportedOptionsResponse,
  ProviderInfo,
} from '@/lib/admin-api'

type TabType = 'imagen' | 'tts' | 'llm'

interface EditableProvider {
  key: string
  label: string
  models: string[]
}

export default function ProviderOptionsPage() {
  const { token } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('imagen')

  const [options, setOptions] = useState<SupportedOptionsResponse>({})
  const [originalOptions, setOriginalOptions] = useState<SupportedOptionsResponse>({})

  // Imagen-specific additional options
  const [imagenExtras, setImagenExtras] = useState({
    aspect_ratios: [] as string[],
    safety_filter_levels: [] as string[],
    person_generation: [] as string[],
    output_resolutions: [] as string[],
  })

  // Edit mode state
  const [editingProvider, setEditingProvider] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<EditableProvider | null>(null)
  const [newProviderKey, setNewProviderKey] = useState('')

  useEffect(() => {
    if (token) {
      fetchOptions()
    }
  }, [token])

  async function fetchOptions() {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const data = await getSupportedOptions(token)
      setOptions(data)
      setOriginalOptions(data)

      // Extract imagen extras
      if (data.imagen) {
        setImagenExtras({
          aspect_ratios: data.imagen.aspect_ratios || [],
          safety_filter_levels: data.imagen.safety_filter_levels || [],
          person_generation: data.imagen.person_generation || [],
          output_resolutions: data.imagen.output_resolutions || [],
        })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load supported options')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!token) return

    try {
      setSaving(true)
      setError(null)

      const optionsToUpdate: Record<string, Record<string, any>> = {}

      if (options.imagen) {
        optionsToUpdate.imagen = {
          providers: options.imagen.providers,
          ...imagenExtras,
        }
      }
      if (options.tts) {
        optionsToUpdate.tts = { providers: options.tts.providers }
      }
      if (options.llm) {
        optionsToUpdate.llm = { providers: options.llm.providers }
      }

      await updateSupportedOptions(
        { options: optionsToUpdate, description: 'Updated via admin panel' },
        token
      )
      setSuccess(true)
      setOriginalOptions(options)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save supported options')
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    setOptions(originalOptions)
    if (originalOptions.imagen) {
      setImagenExtras({
        aspect_ratios: originalOptions.imagen.aspect_ratios || [],
        safety_filter_levels: originalOptions.imagen.safety_filter_levels || [],
        person_generation: originalOptions.imagen.person_generation || [],
        output_resolutions: originalOptions.imagen.output_resolutions || [],
      })
    }
    setSuccess(false)
  }

  function getProvidersForTab(): Record<string, ProviderInfo> {
    switch (activeTab) {
      case 'imagen':
        return options.imagen?.providers || {}
      case 'tts':
        return options.tts?.providers || {}
      case 'llm':
        return options.llm?.providers || {}
    }
  }

  function updateProviders(providers: Record<string, ProviderInfo>) {
    setSuccess(false)
    setOptions((prev) => {
      const updated = { ...prev }
      switch (activeTab) {
        case 'imagen':
          updated.imagen = { ...updated.imagen, providers } as any
          break
        case 'tts':
          updated.tts = { providers }
          break
        case 'llm':
          updated.llm = { providers }
          break
      }
      return updated
    })
  }

  function startEditProvider(key: string, info: ProviderInfo) {
    setEditingProvider(key)
    setEditForm({
      key,
      label: info.label,
      models: Array.isArray(info.models) ? [...info.models] : [],
    })
  }

  function saveEditProvider() {
    if (!editForm) return

    const providers = getProvidersForTab()
    const newProviders = { ...providers }

    // If key changed, delete old key
    if (editingProvider && editingProvider !== editForm.key) {
      delete newProviders[editingProvider]
    }

    newProviders[editForm.key] = {
      label: editForm.label,
      models: editForm.models,
    }

    updateProviders(newProviders)
    setEditingProvider(null)
    setEditForm(null)
  }

  function deleteProvider(key: string) {
    const providers = getProvidersForTab()
    const newProviders = { ...providers }
    delete newProviders[key]
    updateProviders(newProviders)
  }

  function addNewProvider() {
    if (!newProviderKey.trim()) return

    const key = newProviderKey.trim().toLowerCase().replace(/\s+/g, '_')
    const providers = getProvidersForTab()

    if (providers[key]) {
      setError(`Provider "${key}" already exists`)
      return
    }

    updateProviders({
      ...providers,
      [key]: { label: newProviderKey.trim(), models: [] },
    })
    setNewProviderKey('')
  }

  function addModelToEdit(model: string) {
    if (!editForm || !model.trim()) return
    if (editForm.models.includes(model.trim())) return

    setEditForm({
      ...editForm,
      models: [...editForm.models, model.trim()],
    })
  }

  function removeModelFromEdit(index: number) {
    if (!editForm) return
    setEditForm({
      ...editForm,
      models: editForm.models.filter((_, i) => i !== index),
    })
  }

  function updateImagenExtra(key: keyof typeof imagenExtras, values: string[]) {
    setSuccess(false)
    setImagenExtras((prev) => ({ ...prev, [key]: values }))
  }

  const tabs = [
    { id: 'imagen' as TabType, label: 'Image Generation', icon: '🖼️' },
    { id: 'tts' as TabType, label: 'Text-to-Speech', icon: '🔊' },
    { id: 'llm' as TabType, label: 'Large Language Models', icon: '🤖' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading provider options...</div>
      </div>
    )
  }

  const providers = getProvidersForTab()

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Supported Provider Options</h1>
        <p className="mt-1 text-muted-foreground">
          Configure available providers and models for dropdown menus throughout the application.
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4">
          <p className="text-emerald-400">Provider options updated successfully!</p>
        </div>
      )}
      {error && (
        <div className="mb-6 bg-primary/10 border border-primary/30 rounded-lg p-4">
          <p className="text-primary">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-sm text-primary/70 hover:text-primary mt-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-border mb-6 overflow-x-auto">
        <nav className="flex gap-2 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id)
                setEditingProvider(null)
                setEditForm(null)
              }}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-muted-foreground hover:border-border'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Providers List */}
      <div className="gradient-card p-6 space-y-6">
        <div>
          <h3 className="font-semibold text-foreground mb-4">Providers</h3>
          <div className="space-y-3">
            {Object.entries(providers).map(([key, info]) => (
              <div
                key={key}
                className="bg-card rounded-lg border border-border p-4"
              >
                {editingProvider === key && editForm ? (
                  // Edit Mode
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-1">
                          Provider Key
                        </label>
                        <input
                          type="text"
                          value={editForm.key}
                          onChange={(e) =>
                            setEditForm({ ...editForm, key: e.target.value.toLowerCase() })
                          }
                          className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-muted-foreground mb-1">
                          Display Label
                        </label>
                        <input
                          type="text"
                          value={editForm.label}
                          onChange={(e) => setEditForm({ ...editForm, label: e.target.value })}
                          className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-muted-foreground mb-2">
                        Models
                      </label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {editForm.models.map((model, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary text-sm rounded"
                          >
                            {model}
                            <button
                              onClick={() => removeModelFromEdit(index)}
                              className="text-primary/70 hover:text-primary"
                            >
                              &times;
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Add model..."
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              addModelToEdit((e.target as HTMLInputElement).value)
                              ;(e.target as HTMLInputElement).value = ''
                            }
                          }}
                          className="flex-1 px-3 py-2 border border-border bg-muted text-foreground rounded-lg text-sm"
                        />
                        <button
                          onClick={(e) => {
                            const input = e.currentTarget.previousElementSibling as HTMLInputElement
                            addModelToEdit(input.value)
                            input.value = ''
                          }}
                          className="px-3 py-2 bg-muted border border-border text-foreground rounded-lg hover:bg-border text-sm"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingProvider(null)
                          setEditForm(null)
                        }}
                        className="px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={saveEditProvider}
                        className="px-3 py-1 text-sm bg-primary text-foreground rounded hover:bg-primary-dark"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  // View Mode
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm text-primary">{key}</span>
                        <span className="text-muted-foreground">-</span>
                        <span className="font-medium text-foreground">{info.label}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {Array.isArray(info.models) ? (
                          <>
                            {info.models.map((model, index) => (
                              <span
                                key={index}
                                className="px-2 py-0.5 bg-muted text-muted-foreground text-xs rounded"
                              >
                                {model}
                              </span>
                            ))}
                            {info.models.length === 0 && (
                              <span className="text-xs text-muted-foreground italic">No models</span>
                            )}
                          </>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">No models</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => startEditProvider(key, info)}
                        className="px-2 py-1 text-sm text-muted-foreground hover:text-foreground"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteProvider(key)}
                        className="px-2 py-1 text-sm text-primary hover:text-primary-dark"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {Object.keys(providers).length === 0 && (
              <p className="text-muted-foreground text-sm italic">No providers configured</p>
            )}
          </div>

          {/* Add Provider */}
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={newProviderKey}
              onChange={(e) => setNewProviderKey(e.target.value)}
              placeholder="New provider name..."
              className="flex-1 px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
              onKeyDown={(e) => {
                if (e.key === 'Enter') addNewProvider()
              }}
            />
            <button
              onClick={addNewProvider}
              disabled={!newProviderKey.trim()}
              className="px-4 py-2 bg-muted border border-border text-foreground rounded-lg hover:bg-border disabled:opacity-50"
            >
              + Add Provider
            </button>
          </div>
        </div>

        {/* Imagen-specific extras */}
        {activeTab === 'imagen' && (
          <div className="border-t border-border pt-6 space-y-4">
            <h3 className="font-semibold text-foreground">Additional Options</h3>

            <ArrayEditor
              label="Aspect Ratios"
              values={imagenExtras.aspect_ratios}
              onChange={(values) => updateImagenExtra('aspect_ratios', values)}
              placeholder="e.g., 16:9"
            />

            <ArrayEditor
              label="Safety Filter Levels"
              values={imagenExtras.safety_filter_levels}
              onChange={(values) => updateImagenExtra('safety_filter_levels', values)}
              placeholder="e.g., block_few"
            />

            <ArrayEditor
              label="Person Generation Options"
              values={imagenExtras.person_generation}
              onChange={(values) => updateImagenExtra('person_generation', values)}
              placeholder="e.g., allow_all"
            />

            <ArrayEditor
              label="Output Resolutions"
              values={imagenExtras.output_resolutions}
              onChange={(values) => updateImagenExtra('output_resolutions', values)}
              placeholder="e.g., 1K"
            />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleReset}
          className="px-4 py-2 bg-transparent border border-border text-muted-foreground rounded-lg hover:bg-muted"
        >
          Reset Changes
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 gradient-primary-btn rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}

// Helper component for editing string arrays
interface ArrayEditorProps {
  label: string
  values: string[]
  onChange: (values: string[]) => void
  placeholder?: string
}

function ArrayEditor({ label, values, onChange, placeholder }: ArrayEditorProps) {
  const [newValue, setNewValue] = useState('')

  function addValue() {
    if (!newValue.trim()) return
    if (values.includes(newValue.trim())) return
    onChange([...values, newValue.trim()])
    setNewValue('')
  }

  function removeValue(index: number) {
    onChange(values.filter((_, i) => i !== index))
  }

  return (
    <div>
      <label className="block text-sm font-medium text-muted-foreground mb-2">{label}</label>
      <div className="flex flex-wrap gap-2 mb-2">
        {values.map((value, index) => (
          <span
            key={index}
            className="inline-flex items-center gap-1 px-2 py-1 bg-muted text-foreground text-sm rounded"
          >
            {value}
            <button onClick={() => removeValue(index)} className="text-muted-foreground hover:text-foreground">
              &times;
            </button>
          </span>
        ))}
        {values.length === 0 && <span className="text-xs text-muted-foreground italic">None</span>}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={newValue}
          onChange={(e) => setNewValue(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 border border-border bg-muted text-foreground rounded-lg text-sm"
          onKeyDown={(e) => {
            if (e.key === 'Enter') addValue()
          }}
        />
        <button
          onClick={addValue}
          disabled={!newValue.trim()}
          className="px-3 py-2 bg-muted border border-border text-foreground rounded-lg hover:bg-border text-sm disabled:opacity-50"
        >
          Add
        </button>
      </div>
    </div>
  )
}
