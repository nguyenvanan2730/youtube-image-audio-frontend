'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { getChannelDetail, updateChannel, ChannelDetail, ChannelUpdate } from '@/lib/admin-api'
import CharacterEditor from '@/components/admin/CharacterEditor'
import VisualStyleEditor from '@/components/admin/VisualStyleEditor'
import {
  ImagenConfigEditor,
  TTSConfigEditor,
  LLMConfigEditor,
  SubtitleConfigEditor,
  PipelineConfigEditor,
} from '@/components/admin/ConfigEditors'

type TabType = 'basic' | 'characters' | 'visual' | 'imagen' | 'tts' | 'llm' | 'subtitle' | 'pipeline'

export default function ChannelEditPage() {
  const router = useRouter()
  const params = useParams()
  const { token } = useAuth()
  const channelId = parseInt(params.id as string)

  const [channel, setChannel] = useState<ChannelDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('basic')

  // Form state
  const [formData, setFormData] = useState<ChannelUpdate>({})

  useEffect(() => {
    fetchChannel()
  }, [channelId, token])

  async function fetchChannel() {
    if (!token) return

    try {
      setLoading(true)
      const data = await getChannelDetail(channelId, token)
      setChannel(data)
      setFormData({
        name: data.name,
        name_en: data.name_en,
        description: data.description,
        language: data.language,
        target_audience: data.target_audience,
        content_type: data.content_type,
        is_active: data.is_active,
        default_character_key: data.default_character_key,
        characters: data.characters,
        visual_style: data.visual_style,
        config_imagen: data.config_imagen,
        config_tts: data.config_tts,
        config_llm: data.config_llm,
        config_subtitle: data.config_subtitle,
        config_pipeline: data.config_pipeline,
      })
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load channel')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    if (!token) return

    try {
      setSaving(true)
      setError(null)
      await updateChannel(channelId, formData, token)
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
      await fetchChannel()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update channel')
    } finally {
      setSaving(false)
    }
  }

  function handleInputChange(field: keyof ChannelUpdate, value: any) {
    setSuccess(false)
    setFormData((prev) => {
      if (field !== 'characters') return { ...prev, [field]: value }

      const nextCharacters: Record<string, any> | null =
        value && typeof value === 'object' && !Array.isArray(value) ? value : null

      const next: ChannelUpdate = { ...prev, characters: nextCharacters }

      const characterKeys = nextCharacters ? Object.keys(nextCharacters) : []
      if (characterKeys.length === 0) {
        next.default_character_key = null
      } else if (!next.default_character_key || !(next.default_character_key in nextCharacters!)) {
        next.default_character_key = characterKeys[0]
      }

      return next
    })
  }

  const tabs = [
    { id: 'basic' as TabType, label: 'Basic Info', icon: '📝' },
    { id: 'characters' as TabType, label: 'Characters', icon: '👤' },
    { id: 'visual' as TabType, label: 'Visual Style', icon: '🎨' },
    { id: 'imagen' as TabType, label: 'Image Gen', icon: '🖼️' },
    { id: 'tts' as TabType, label: 'TTS', icon: '🔊' },
    { id: 'llm' as TabType, label: 'LLM', icon: '🤖' },
    { id: 'subtitle' as TabType, label: 'Subtitle', icon: '💬' },
    { id: 'pipeline' as TabType, label: 'Pipeline', icon: '⚙️' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading channel...</div>
      </div>
    )
  }

  if (!channel) {
    return (
      <div className="bg-primary/10 border border-primary/30 rounded-lg p-4">
        <p className="text-primary">Channel not found</p>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => router.push('/admin/channels')}
          className="text-sm text-muted-foreground hover:text-muted-foreground mb-2"
        >
          ← Back to Channels
        </button>
        <h1 className="text-2xl font-bold text-foreground">Edit Channel</h1>
        <p className="mt-1 text-muted-foreground">
          Channel ID: {channel.id} • {channel.project_count} projects
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 bg-emerald-600/10 border border-emerald-600/30 rounded-lg p-4">
          <p className="text-emerald-400">✓ Channel updated successfully!</p>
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

      <form
        onSubmit={(e) => {
          e.preventDefault()
        }}
      >
        {/* Basic Information Tab */}
        {activeTab === 'basic' && (
          <div className="gradient-card p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Channel Name *
                </label>
                <input
                  type="text"
                  value={formData.name || ''}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  English Name
                </label>
                <input
                  type="text"
                  value={formData.name_en || ''}
                  onChange={(e) => handleInputChange('name_en', e.target.value)}
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Language *
                </label>
                <select
                  value={formData.language || 'en'}
                  onChange={(e) => handleInputChange('language', e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                >
                  <option value="en">English</option>
                  <option value="ja">Japanese</option>
                  <option value="vi">Vietnamese</option>
                  <option value="ko">Korean</option>
                  <option value="zh">Chinese</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Content Type
                </label>
                <input
                  type="text"
                  value={formData.content_type || ''}
                  onChange={(e) => handleInputChange('content_type', e.target.value)}
                  placeholder="e.g., educational, storytelling"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Target Audience
                </label>
                <input
                  type="text"
                  value={formData.target_audience || ''}
                  onChange={(e) => handleInputChange('target_audience', e.target.value)}
                  placeholder="e.g., Japanese learners (N5-N3)"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-2">
                  Default Character Key
                </label>
                <input
                  type="text"
                  value={formData.default_character_key || ''}
                  onChange={(e) => handleInputChange('default_character_key', e.target.value)}
                  placeholder="e.g., linh, stick"
                  className="w-full px-3 py-2 bg-muted border border-border text-foreground placeholder:text-muted-foreground rounded-lg focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>

              <div className="flex items-center">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active ?? true}
                    onChange={(e) => handleInputChange('is_active', e.target.checked)}
                    className="w-4 h-4 text-primary border-border rounded focus:ring-ring"
                  />
                  <span className="ml-2 text-sm font-medium text-muted-foreground">
                    Channel is active
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Characters Tab */}
        {activeTab === 'characters' && (
          <CharacterEditor
            characters={formData.characters ?? null}
            onChange={(characters) => handleInputChange('characters', characters)}
          />
        )}

        {/* Visual Style Tab */}
        {activeTab === 'visual' && (
          <VisualStyleEditor
            visualStyle={formData.visual_style || null}
            onChange={(visualStyle) => handleInputChange('visual_style', visualStyle)}
          />
        )}

        {/* Image Generation Config Tab */}
        {activeTab === 'imagen' && (
          <ImagenConfigEditor
            config={formData.config_imagen || null}
            onChange={(config) => handleInputChange('config_imagen', config)}
          />
        )}

        {/* TTS Config Tab */}
        {activeTab === 'tts' && (
          <TTSConfigEditor
            config={formData.config_tts || null}
            onChange={(config) => handleInputChange('config_tts', config)}
          />
        )}

        {/* LLM Config Tab */}
        {activeTab === 'llm' && (
          <LLMConfigEditor
            config={formData.config_llm || null}
            onChange={(config) => handleInputChange('config_llm', config)}
          />
        )}

        {/* Subtitle Config Tab */}
        {activeTab === 'subtitle' && (
          <SubtitleConfigEditor
            config={formData.config_subtitle || null}
            onChange={(config) => handleInputChange('config_subtitle', config)}
          />
        )}

        {/* Pipeline Config Tab */}
        {activeTab === 'pipeline' && (
          <PipelineConfigEditor
            config={formData.config_pipeline || null}
            onChange={(config) => handleInputChange('config_pipeline', config)}
          />
        )}

        {/* Form Actions */}
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.push('/admin/channels')}
            className="px-4 py-2 bg-transparent border border-border text-muted-foreground rounded-lg hover:bg-muted"
          >
            Cancel
          </button>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={fetchChannel}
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
      </form>
    </div>
  )
}
