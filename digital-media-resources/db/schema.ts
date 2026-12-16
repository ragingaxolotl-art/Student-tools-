export const visemePresets = {
  tableName: 'viseme_presets',
  columns: {
    visemeId: {name: 'viseme_id', type: 'text', primaryKey: true, notNull: true},
    valuesJson: {name: 'values_json', type: 'text', notNull: true},
    updatedAt: {name: 'updated_at', type: 'text', notNull: true, default: 'CURRENT_TIMESTAMP'}
  }
} as const;
