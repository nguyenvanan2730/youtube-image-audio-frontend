'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  getChannelDefaults,
  updateChannelDefaults,
  SystemConfigDefaults,
} from '@/lib/admin-api'
import {
  ImagenConfigEditor,
  TTSConfigEditor,
  LLMConfigEditor,
  SubtitleConfigEditor,
  PipelineConfigEditor,
  VideoConfigEditor,
} from '@/components/admin/ConfigEditors'

type TabType = 'imagen' | 'tts' | 'llm' | 'subtitle' | 'pipeline' | 'video'

export default function SystemConfigPage() {
  const { token } = useAuth()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('imagen')

  const [configData, setConfigData] = useState<SystemConfigDefaults>({})
  const [originalData, setOriginalData] = useState<SystemConfigDefaults>({})

  useEffect(() => {
    if (token) {
      fetchConfig()
    }
  }, [token])

  async function fetchConfig() {
    if (!token) return

    try {
      setLoading(true)
      setError(null)
      const data = await getChannelDefaults(token)
      setConfigData(data)
      setOriginalData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load system config')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!token) return

    try {
      setSaving(true)
      setError(null)

      const configs: Record<string, Record<string, any>> = {}
      if (configData.config_imagen) configs.config_imagen = configData.config_imagen
      if (configData.config_tts) configs.config_tts = configData.config_tts
      if (configData.config_llm) configs.config_llm = configData.config_llm
      if (configData.config_subtitle) configs.config_subtitle = configData.config_subtitle
      if (configData.config_pipeline) configs.config_pipeline = configData.config_pipeline
      if (configData.config_video) configs.config_video = configData.config_video

      await updateChannelDefaults(
        { configs, description: 'Updated via admin panel' },
        token
      )
      setSuccess(true)
      setOriginalData(configData)
      setTimeout(() => setSuccess(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save system config')
    } finally {
      setSaving(false)
    }
  }

  function handleReset() {
    setConfigData(originalData)
    setSuccess(false)
  }

  function handleConfigChange(key: keyof SystemConfigDefaults, value: Record<string, any>) {
    setSuccess(false)
    setConfigData((prev) => ({ ...prev, [key]: value }))
  }

  const tabs = [
    { id: 'imagen' as TabType, label: 'Image Gen', icon: '🖼️' },
    { id: 'tts' as TabType, label: 'TTS', icon: '🔊' },
    { id: 'llm' as TabType, label: 'LLM', icon: '🤖' },
    { id: 'subtitle' as TabType, label: 'Subtitle', icon: '💬' },
    { id: 'pipeline' as TabType, label: 'Pipeline', icon: '⚙️' },
    { id: 'video' as TabType, label: 'Video', icon: '🎬' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading system configuration...</div>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">System Configuration Defaults</h1>
        <p className="mt-1 text-muted-foreground">
          Configure default values for new channels. These settings are inherited by all new
          channels unless overridden.
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4">
          <p className="text-emerald-400">System configuration updated successfully!</p>
        </div>
      )}
      {error && (
        <div className="mb-6 bg-primary/10 border border-primary/30 rounded-lg p-4">
          <p className="text-primary">{error}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-border mb-6 overflow-x-auto">
        <nav className="flex gap-2 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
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

      {/* Tab Content */}
      <div className="gradient-card p-6">
        {activeTab === 'imagen' && (
          <ImagenConfigEditor
            config={configData.config_imagen || null}
            onChange={(config) => handleConfigChange('config_imagen', config)}
          />
        )}

        {activeTab === 'tts' && (
          <TTSConfigEditor
            config={configData.config_tts || null}
            onChange={(config) => handleConfigChange('config_tts', config)}
          />
        )}

        {activeTab === 'llm' && (
          <LLMConfigEditor
            config={configData.config_llm || null}
            onChange={(config) => handleConfigChange('config_llm', config)}
          />
        )}

        {activeTab === 'subtitle' && (
          <SubtitleConfigEditor
            config={configData.config_subtitle || null}
            onChange={(config) => handleConfigChange('config_subtitle', config)}
          />
        )}

        {activeTab === 'pipeline' && (
          <PipelineConfigEditor
            config={configData.config_pipeline || null}
            onChange={(config) => handleConfigChange('config_pipeline', config)}
          />
        )}

        {activeTab === 'video' && (
          <VideoConfigEditor
            config={configData.config_video || null}
            onChange={(config) => handleConfigChange('config_video', config)}
          />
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
