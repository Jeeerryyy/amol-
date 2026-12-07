import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';

export interface MasterIngredientItem {
  id: string;
  name: string;
  group_name: string;
  is_custom?: number;
  sort_order?: number;
}

export interface MasterTagItem {
  id: string;
  name: string;
  hint?: string;
  is_custom?: number;
  sort_order?: number;
}

const DEFAULT_TAG_FALLBACK: MasterTagItem[] = [
  { id: 'tag_spicy', name: 'Spicy', hint: 'Hot / chilli-forward dishes' },
  { id: 'tag_sweet', name: 'Sweet', hint: 'Sweet, creamy, or dessert-style' },
  { id: 'tag_crunchy', name: 'Crunchy', hint: 'Crisp / crunchy texture' },
  { id: 'tag_overloaded_cheese', name: 'Overloaded Cheese', hint: 'Cheese-heavy / extra-cheese dishes' },
  { id: 'tag_green_gravy', name: 'Green Gravy', hint: 'Spinach / palak green gravy' },
  { id: 'tag_red_green_gravy', name: 'Red & Green Gravy', hint: 'Mixed red tomato & green palak gravy' },
  { id: 'tag_jain', name: 'Jain', hint: 'Available without onion or garlic' },
];

const GROUP_OPTIONS = [
  'Vegetables',
  'Dairy & Cheese',
  'Sauces & Spreads',
  'Spices & Seasonings',
  'Breads & Bases',
  'Rice & Noodles',
  'Beverages',
  'Desserts',
  'Other',
  'Custom',
];

interface MenuIngredientsPickerProps {
  selectedIngredients: string[];
  onChangeIngredients: (next: string[]) => void;
  ingredientNote: string;
  onChangeIngredientNote: (note: string) => void;
  tags: string[];
  onChangeTags: (nextTags: string[]) => void;
  masterIngredients: MasterIngredientItem[];
  onCreateCustomIngredient: (name: string, groupName: string) => Promise<MasterIngredientItem | null>;
  masterTags?: MasterTagItem[];
  onCreateCustomTag?: (name: string) => Promise<MasterTagItem | null>;
}

export const MenuIngredientsPicker: React.FC<MenuIngredientsPickerProps> = ({
  selectedIngredients = [],
  onChangeIngredients,
  ingredientNote = '',
  onChangeIngredientNote,
  tags = [],
  onChangeTags,
  masterIngredients = [],
  onCreateCustomIngredient,
  masterTags = [],
  onCreateCustomTag,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeGroup, setActiveGroup] = useState<string>('All');
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState('Other');
  const [addingCustom, setAddingCustom] = useState(false);
  const [customTagName, setCustomTagName] = useState('');
  const [addingCustomTag, setAddingCustomTag] = useState(false);

  const selectedLowerSet = useMemo(
    () => new Set((selectedIngredients || []).map((i) => String(i).trim().toLowerCase()).filter(Boolean)),
    [selectedIngredients]
  );

  const mergedCatalog = useMemo(() => {
    const byLower = new Map<string, MasterIngredientItem>();
    for (const item of masterIngredients) {
      const k = String(item.name || '').trim().toLowerCase();
      if (k && !byLower.has(k)) byLower.set(k, item);
    }
    for (const raw of selectedIngredients || []) {
      const clean = String(raw || '').trim();
      const k = clean.toLowerCase();
      if (k && !byLower.has(k)) {
        byLower.set(k, {
          id: `custom_inline_${k.replace(/[^a-z0-9]+/g, '_')}`,
          name: clean,
          group_name: 'Custom',
          is_custom: 1,
        });
      }
    }
    return Array.from(byLower.values());
  }, [masterIngredients, selectedIngredients]);

  const availableGroups = useMemo(() => {
    const present = new Set<string>(mergedCatalog.map((i) => i.group_name || 'Other'));
    const ordered = GROUP_OPTIONS.filter((g) => present.has(g));
    for (const g of present) {
      if (!ordered.includes(g)) ordered.push(g);
    }
    return ['All', 'Selected', ...ordered];
  }, [mergedCatalog]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return mergedCatalog.filter((item) => {
      const isSelected = selectedLowerSet.has(item.name.toLowerCase());
      if (activeGroup === 'Selected' && !isSelected) return false;
      if (activeGroup !== 'All' && activeGroup !== 'Selected' && item.group_name !== activeGroup) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.group_name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mergedCatalog, activeGroup, searchTerm, selectedLowerSet]);

  const toggleIngredient = (name: string) => {
    const clean = name.trim();
    const targetLower = clean.toLowerCase();
    const exists = selectedLowerSet.has(targetLower);
    const next = exists
      ? (selectedIngredients || []).filter((i) => String(i).trim().toLowerCase() !== targetLower)
      : [...(selectedIngredients || []), clean];
    onChangeIngredients(next);
  };

  const hasTag = (tagName: string) =>
    (tags || []).some((t) => String(t).trim().toLowerCase() === tagName.toLowerCase());

  const toggleSpecialTag = (tagName: string) => {
    const clean = tagName.trim();
    const lower = clean.toLowerCase();
    const next = hasTag(clean)
      ? (tags || []).filter((t) => String(t).trim().toLowerCase() !== lower && String(t).trim().toLowerCase() !== 'veg')
      : [...(tags || []).filter((t) => String(t).trim().toLowerCase() !== 'veg'), clean];
    onChangeTags(next);
  };

  const mergedTagCatalog = useMemo(() => {
    const byLower = new Map<string, MasterTagItem>();
    const source = masterTags.length > 0 ? masterTags : DEFAULT_TAG_FALLBACK;
    for (const t of source) {
      const clean = String(t.name || '').trim();
      const lower = clean.toLowerCase();
      if (!clean || lower === 'veg') continue;
      if (!byLower.has(lower)) byLower.set(lower, { ...t, name: clean });
    }
    for (const raw of tags || []) {
      const clean = String(raw || '').trim();
      const lower = clean.toLowerCase();
      if (!clean || lower === 'veg') continue;
      if (!byLower.has(lower)) {
        byLower.set(lower, {
          id: `custom_tag_inline_${lower.replace(/[^a-z0-9]+/g, '_')}`,
          name: clean,
          hint: 'Custom dish tag',
          is_custom: 1,
        });
      }
    }
    return Array.from(byLower.values());
  }, [masterTags, tags]);

  const handleAddCustomTag = async () => {
    const trimmed = customTagName.trim().replace(/\s+/g, ' ');
    if (!trimmed || addingCustomTag || trimmed.toLowerCase() === 'veg') return;
    setAddingCustomTag(true);
    try {
      const created = onCreateCustomTag ? await onCreateCustomTag(trimmed) : null;
      const resolvedName = created?.name || trimmed;
      if (!hasTag(resolvedName)) {
        onChangeTags([
          ...(tags || []).filter((t) => String(t).trim().toLowerCase() !== 'veg'),
          resolvedName,
        ]);
      }
      setCustomTagName('');
    } finally {
      setAddingCustomTag(false);
    }
  };

  const handleAddCustom = async () => {
    const trimmed = customName.trim().replace(/\s+/g, ' ');
    if (!trimmed || addingCustom) return;
    setAddingCustom(true);
    try {
      const created = await onCreateCustomIngredient(trimmed, customGroup);
      const resolvedName = created?.name || trimmed;
      if (!selectedLowerSet.has(resolvedName.toLowerCase())) {
        onChangeIngredients([...(selectedIngredients || []), resolvedName]);
      }
      setCustomName('');
    } finally {
      setAddingCustom(false);
    }
  };

  return (
    <div
      style={{
        background: 'var(--admin-surface-subtle)',
        padding: '16px',
        borderRadius: '12px',
        border: '1px solid var(--admin-border)',
        marginBottom: '18px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          marginBottom: '10px',
        }}
      >
        <div>
          <label className="admin-label" style={{ marginBottom: '2px' }}>
            Dish Ingredients ({selectedIngredients.length} selected)
          </label>
          <span style={{ fontSize: '12px', color: 'var(--admin-text-dim)' }}>
            Tick ingredients shown to customers when they tap this dish.
          </span>
        </div>
        {selectedIngredients.length > 0 && (
          <button
            type="button"
            className="admin-btn admin-btn-ghost admin-btn-sm"
            onClick={() => onChangeIngredients([])}
            style={{ color: 'var(--admin-danger)' }}
          >
            Clear All
          </button>
        )}
      </div>

      {/* Selected Pills Strip */}
      {selectedIngredients.length > 0 ? (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '6px',
            marginBottom: '12px',
            padding: '10px',
            background: '#fff',
            borderRadius: '8px',
            border: '1px solid var(--admin-border)',
          }}
        >
          {selectedIngredients.map((ing) => (
            <span
              key={ing}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 8px',
                borderRadius: '999px',
                background: 'var(--ds-accent-soft, #FDF0E3)',
                border: '1px solid rgba(245, 130, 32, 0.35)',
                color: 'var(--ds-accent-ink, #A84F06)',
                fontSize: '12px',
                fontWeight: 500,
              }}
            >
              <Check size={11} />
              <span>{ing}</span>
              <button
                type="button"
                aria-label={`Remove ${ing}`}
                onClick={() => toggleIngredient(ing)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  color: 'var(--ds-accent-ink, #A84F06)',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <div
          style={{
            marginBottom: '12px',
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px dashed var(--admin-border)',
            fontSize: '12.5px',
            color: 'var(--admin-text-dim)',
          }}
        >
          No ingredients ticked yet. Check items below or add a custom ingredient.
        </div>
      )}

      {/* Search & Group Filter */}
      <div style={{ position: 'relative', marginBottom: '10px' }}>
        <Search
          size={14}
          style={{
            position: 'absolute',
            left: '10px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--admin-text-dim)',
          }}
        />
        <input
          type="text"
          className="admin-input"
          aria-label="Filter master ingredients"
          placeholder="Search ingredients (e.g. Paneer, Mozzarella, Butter)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ paddingLeft: '32px', minHeight: '36px', fontSize: '13px', background: '#fff' }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginBottom: '10px' }}>
        {availableGroups.map((grp) => {
          const isActive = activeGroup === grp;
          return (
            <button
              key={grp}
              type="button"
              onClick={() => setActiveGroup(grp)}
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: isActive ? 600 : 500,
                cursor: 'pointer',
                  border: isActive ? '1px solid var(--ds-primary, #3A2118)' : '1px solid var(--admin-border)',
                  background: isActive ? 'var(--ds-primary, #3A2118)' : '#fff',
                  color: isActive ? '#FFF8F0' : 'var(--admin-text-main)',
              }}
            >
              {grp === 'Selected' ? `Selected (${selectedIngredients.length})` : grp}
            </button>
          );
        })}
      </div>

      {/* Checkbox Grid */}
      <div
        data-testid="ingredient-checkbox-grid"
        style={{
          maxHeight: '220px',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
          gap: '6px',
          padding: '8px',
          background: '#fff',
          borderRadius: '8px',
          border: '1px solid var(--admin-border)',
          marginBottom: '12px',
        }}
      >
        {filteredItems.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', fontSize: '12.5px', color: 'var(--admin-text-dim)', padding: '8px' }}>
            No matching ingredients found. Add it as a custom ingredient below.
          </div>
        ) : (
          filteredItems.map((item) => {
            const checked = selectedLowerSet.has(item.name.toLowerCase());
            return (
              <label
                key={item.id || item.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '6px 8px',
                  borderRadius: '7px',
                  cursor: 'pointer',
                  fontSize: '12.5px',
                  background: checked ? 'var(--ds-accent-soft, #FDF0E3)' : 'var(--admin-surface-subtle)',
                  border: checked ? '1px solid rgba(245, 130, 32, 0.45)' : '1px solid transparent',
                  fontWeight: checked ? 600 : 400,
                  userSelect: 'none',
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleIngredient(item.name)}
                  style={{ accentColor: 'var(--admin-accent)', flexShrink: 0 }}
                />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </span>
              </label>
            );
          })
        )}
      </div>

      {/* Add Custom Ingredient */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          alignItems: 'center',
          marginBottom: '14px',
        }}
      >
        <input
          type="text"
          className="admin-input"
          aria-label="Custom ingredient name"
          placeholder="Add custom ingredient..."
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddCustom();
            }
          }}
          style={{ flex: '1 1 180px', minHeight: '36px', fontSize: '13px', background: '#fff' }}
        />
        <select
          className="admin-select"
          aria-label="Custom ingredient category group"
          value={customGroup}
          onChange={(e) => setCustomGroup(e.target.value)}
          style={{ flex: '0 1 160px', minHeight: '36px', fontSize: '12.5px', background: '#fff' }}
        >
          {GROUP_OPTIONS.map((grp) => (
            <option key={grp} value={grp}>
              {grp}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="admin-btn admin-btn-secondary admin-btn-sm"
          disabled={addingCustom || !customName.trim()}
          onClick={handleAddCustom}
        >
          <Plus size={14} />
          <span>{addingCustom ? 'Adding...' : 'Add Custom'}</span>
        </button>
      </div>

      {/* Preparation Note ("What is used to make it") */}
      <div className="admin-form-group" style={{ marginBottom: '12px' }}>
        <label className="admin-label">Preparation / What Is Used Note (Optional)</label>
        <input
          type="text"
          className="admin-input"
          style={{ background: '#fff' }}
          placeholder="e.g. Coated in fine noodle threads, Veg patty: potato, green peas, carrot"
          value={ingredientNote || ''}
          onChange={(e) => onChangeIngredientNote(e.target.value)}
        />
      </div>

      {/* Dish Style & Custom Tags (Spicy, Sweet, Crunchy & custom reusable tags) */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px', flexWrap: 'wrap' }}>
          <label className="admin-label" style={{ marginBottom: 0 }}>
            Dish Tags (Menu Filters & Badges)
          </label>
          <span style={{ fontSize: '11.5px', color: 'var(--admin-text-dim)' }}>
            Select multiple tags or add a custom tag below
          </span>
        </div>
        <div data-testid="dish-tags-checkbox-grid" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          {mergedTagCatalog.map((t) => {
            const checked = hasTag(t.name);
            return (
              <label
                key={t.id || t.name}
                title={t.hint || t.name}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 10px',
                  borderRadius: '999px',
                  fontSize: '12.5px',
                  cursor: 'pointer',
                  background: checked ? 'var(--ds-accent-soft, #FDF0E3)' : '#fff',
                  border: checked ? '1px solid rgba(245, 130, 32, 0.55)' : '1px solid var(--admin-border)',
                  color: checked ? 'var(--ds-primary, #3A2118)' : 'var(--admin-text-main)',
                  fontWeight: checked ? 600 : 400,
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSpecialTag(t.name)}
                  style={{ accentColor: 'var(--ds-primary, #3A2118)' }}
                />
                <span>{t.name}</span>
              </label>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="admin-input"
            aria-label="Custom dish tag name"
            placeholder="Create custom tag (e.g. Chef Special, Kids Fav)..."
            value={customTagName}
            onChange={(e) => setCustomTagName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomTag();
              }
            }}
            style={{ flex: '1 1 200px', minHeight: '34px', fontSize: '12.5px', background: '#fff' }}
          />
          <button
            type="button"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            disabled={addingCustomTag || !customTagName.trim()}
            onClick={handleAddCustomTag}
          >
            <Plus size={14} />
            <span>{addingCustomTag ? 'Adding...' : 'Add Tag'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
