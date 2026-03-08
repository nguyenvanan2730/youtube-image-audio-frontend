'use client'

import { useState } from 'react'

interface VisualStyleEditorProps {
  visualStyle: Record<string, any> | null
  onChange: (visualStyle: Record<string, any>) => void
}

export default function VisualStyleEditor({ visualStyle, onChange }: VisualStyleEditorProps) {
  const [colors, setColors] = useState<string[]>(
    visualStyle?.color_palette || ['#E8F4F8', '#B8D4E0', '#7A9E9F', '#4A5D5E']
  )

  function handleFieldChange(field: string, value: any) {
    const newStyle = {
      ...(visualStyle || {}),
      [field]: value,
    }
    onChange(newStyle)
  }

  function handleColorChange(index: number, value: string) {
    const newColors = [...colors]
    newColors[index] = value
    setColors(newColors)
    handleFieldChange('color_palette', newColors)
  }

  function addColor() {
    const newColors = [...colors, '#000000']
    setColors(newColors)
    handleFieldChange('color_palette', newColors)
  }

  function removeColor(index: number) {
    if (colors.length <= 1) return
    const newColors = colors.filter((_, i) => i !== index)
    setColors(newColors)
    handleFieldChange('color_palette', newColors)
  }

  return (
    <div className="space-y-6">
      {/* Style Description */}
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Visual Style</h4>
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-2">
            Style Description
          </label>
          <textarea
            value={visualStyle?.style || ''}
            onChange={(e) => handleFieldChange('style', e.target.value)}
            rows={3}
            placeholder="e.g., Minimalist illustration, calm and peaceful aesthetic"
            className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg focus:ring-2 focus:ring-ring/30"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Describe the overall visual style and aesthetic
          </p>
        </div>
      </div>

      {/* Color Palette */}
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Color Palette</h4>
        <div className="space-y-3">
          {colors.map((color, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => handleColorChange(index, e.target.value)}
                  className="w-12 h-10 rounded border border-border cursor-pointer"
                />
                <input
                  type="text"
                  value={color}
                  onChange={(e) => handleColorChange(index, e.target.value)}
                  placeholder="#000000"
                  className="flex-1 px-3 py-2 border border-border bg-muted text-foreground rounded-lg font-mono text-sm"
                />
                <div
                  className="w-20 h-10 rounded border border-border"
                  style={{ backgroundColor: color }}
                />
              </div>
              <button
                type="button"
                onClick={() => removeColor(index)}
                disabled={colors.length <= 1}
                className="px-3 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addColor}
            className="text-sm text-primary hover:text-primary"
          >
            + Add Color
          </button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Define the color palette for thumbnails and visual elements
        </p>
      </div>

      {/* Typography */}
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Typography</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Primary Font
            </label>
            <input
              type="text"
              value={visualStyle?.font_primary || ''}
              onChange={(e) => handleFieldChange('font_primary', e.target.value)}
              placeholder="e.g., Inter, Roboto"
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
            <p className="mt-1 text-xs text-muted-foreground">Main font for headings</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-2">
              Secondary Font
            </label>
            <input
              type="text"
              value={visualStyle?.font_secondary || ''}
              onChange={(e) => handleFieldChange('font_secondary', e.target.value)}
              placeholder="e.g., Merriweather, Georgia"
              className="w-full px-3 py-2 border border-border bg-muted text-foreground rounded-lg"
            />
            <p className="mt-1 text-xs text-muted-foreground">Font for body text</p>
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-card rounded-lg border border-border p-6">
        <h4 className="font-semibold text-foreground mb-4">Preview</h4>
        <div className="bg-secondary rounded-lg p-6">
          <div className="flex gap-2 mb-4">
            {colors.map((color, index) => (
              <div
                key={index}
                className="flex-1 h-20 rounded-lg shadow-sm"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <div className="space-y-2">
            <p
              className="text-2xl font-bold"
              style={{ fontFamily: visualStyle?.font_primary || 'sans-serif' }}
            >
              Primary Font (Heading)
            </p>
            <p
              className="text-base"
              style={{ fontFamily: visualStyle?.font_secondary || 'serif' }}
            >
              Secondary font for body text and longer content.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
