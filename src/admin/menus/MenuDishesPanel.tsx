import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Edit,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ImageOff,
  Search,
  Trash2,
} from 'lucide-react';
import { optimizeImageUrl } from '../../utils/network';
import {
  DEFAULT_MENU_TABS,
  MenuTabCatalogItem,
  normalizeCategoryGroupId,
} from '../../../menuTabs.config.js';

interface MenuDishesPanelProps {
  isMobileView: boolean;
  categories: any[];
  menuTabs?: MenuTabCatalogItem[];
  filteredDishes: any[];
  visibleDishes: any[];
  visibleLimit: number;
  setVisibleLimit: React.Dispatch<React.SetStateAction<number>>;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  menuScopeFilter: 'all' | 'main' | 'special';
  setMenuScopeFilter: React.Dispatch<React.SetStateAction<'all' | 'main' | 'special'>>;
  categoryFilter: string;
  setCategoryFilter: React.Dispatch<React.SetStateAction<string>>;
  availFilter: string;
  setAvailFilter: React.Dispatch<React.SetStateAction<string>>;
  visFilter: string;
  setVisFilter: React.Dispatch<React.SetStateAction<string>>;
  selectedDishIds: string[];
  setSelectedDishIds: React.Dispatch<React.SetStateAction<string[]>>;
  dishImagesMode?: 'off' | 'selected' | 'all';
  onChangeDishImagesMode?: (mode: 'off' | 'selected' | 'all') => void;
  savingImagesMode?: boolean;
  enabledDishImagesCount?: number;
  formatVariantRange: (variants: any[], useSpecial: boolean) => string;
  onBulkAction: (action: 'set_available' | 'set_visible' | 'set_show_image' | 'delete', value?: boolean) => void;
  onToggleAvailable: (dish: any) => void;
  onToggleVisible: (dish: any) => void;
  onToggleDishImage?: (dish: any) => void;
  onMoveDishOrder: (index: number, direction: 'up' | 'down') => void;
  onDuplicateDish: (dishId: string) => void;
  onOpenEditDish: (dish: any) => void;
  onDeleteDish: (dishId: string, dishName: string) => void;
}

export const MenuDishesPanel: React.FC<MenuDishesPanelProps> = ({
  isMobileView,
  categories,
  menuTabs = DEFAULT_MENU_TABS,
  filteredDishes,
  visibleDishes,
  visibleLimit,
  setVisibleLimit,
  searchQuery,
  setSearchQuery,
  menuScopeFilter,
  setMenuScopeFilter,
  categoryFilter,
  setCategoryFilter,
  availFilter,
  setAvailFilter,
  visFilter,
  setVisFilter,
  selectedDishIds,
  setSelectedDishIds,
  dishImagesMode = 'off',
  onChangeDishImagesMode,
  savingImagesMode = false,
  enabledDishImagesCount = 0,
  formatVariantRange,
  onBulkAction,
  onToggleAvailable,
  onToggleVisible,
  onToggleDishImage,
  onMoveDishOrder,
  onDuplicateDish,
  onOpenEditDish,
  onDeleteDish,
}) => (
  <div>
    {/* Dish Images Display Switch (Master Option A: Off / Selected Dishes / All Dishes) */}
    {onChangeDishImagesMode && (
      <div
        className="admin-card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '12px',
        }}
      >
        <div style={{ minWidth: '220px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '13.5px', fontWeight: 600 }}>
            <ImageIcon size={16} style={{ color: 'var(--admin-accent)' }} />
            <span>Menu Dish Photos Display</span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--admin-text-dim)', marginTop: '2px' }}>
            {dishImagesMode === 'off'
              ? 'Off (Default): Menu shows category images & dish ingredients only (no dish item photos).'
              : dishImagesMode === 'selected'
                ? `Selected Dishes: Showing photos only for the ${enabledDishImagesCount} dish(es) with photo toggle turned ON.`
                : 'All Dishes: Showing saved Cloudinary photos on all menu dish cards, modal & fullscreen zoom.'}
          </div>
        </div>

        <div
          role="group"
          aria-label="Dish Photos Display Mode"
          style={{
            display: 'inline-flex',
            background: 'var(--admin-surface-subtle)',
            padding: '4px',
            borderRadius: '10px',
            border: '1px solid var(--admin-border)',
            gap: '4px',
            flexWrap: 'wrap',
          }}
        >
          {(
            [
              { id: 'off', label: 'Off (Ingredients Only)' },
              { id: 'selected', label: `Selected Dishes (${enabledDishImagesCount})` },
              { id: 'all', label: 'All Dishes' },
            ] as const
          ).map((opt) => {
            const active = dishImagesMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={savingImagesMode}
                onClick={() => onChangeDishImagesMode(opt.id)}
                data-testid={`dish-images-mode-${opt.id}`}
                className={`admin-btn admin-btn-sm ${active ? 'admin-btn-primary' : 'admin-btn-ghost'}`}
                style={{
                  minHeight: '32px',
                  fontSize: '12px',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    )}

    {/* Filters & Search Toolbar */}
    <div
      className="admin-card"
      style={{ padding: '14px 16px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', width: '100%', boxSizing: 'border-box' }}
    >
      <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
        <input
          type="text"
          aria-label="Search dishes"
          placeholder="Search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="admin-input"
          style={{ paddingLeft: '38px', minHeight: '38px' }}
        />
        <Search
          size={16}
          style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--admin-text-dim)',
          }}
        />
      </div>

      <select
        aria-label="Filter by menu scope"
        value={menuScopeFilter}
        onChange={(e: any) => setMenuScopeFilter(e.target.value)}
        className="admin-select"
        style={{ flex: '1 1 150px', minWidth: '148px', minHeight: '38px', fontSize: '13px' }}
      >
        <option value="all">All Menus</option>
        <option value="main">Main Menu Only</option>
        <option value="special">Special Menu Only</option>
      </select>

      <select
        aria-label="Filter by category"
        value={categoryFilter}
        onChange={(e) => setCategoryFilter(e.target.value)}
        className="admin-select"
        style={{ flex: '1 1 170px', minWidth: '160px', minHeight: '38px', fontSize: '13px' }}
      >
        <option value="">All Categories</option>
        {(() => {
          const assignableTabs = menuTabs.filter((t) => t.kind !== 'all' && t.id !== 'all');
          const assignableIds = assignableTabs.map((t) => t.id);
          return assignableTabs.map((tab) => {
            const tabCats = categories.filter(
              (c) => normalizeCategoryGroupId(c.group_id, c.name || c.id, assignableIds) === tab.id
            );
            if (tabCats.length === 0) return null;
            return (
              <optgroup key={tab.id} label={tab.label}>
                {tabCats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            );
          });
        })()}
      </select>

      <select
        aria-label="Filter by availability"
        value={availFilter}
        onChange={(e) => setAvailFilter(e.target.value)}
        className="admin-select"
        style={{ flex: '1 1 155px', minWidth: '150px', minHeight: '38px', fontSize: '13px' }}
      >
        <option value="">All Availability</option>
        <option value="1">Available</option>
        <option value="0">Sold Out</option>
      </select>

      <select
        aria-label="Filter by visibility"
        value={visFilter}
        onChange={(e) => setVisFilter(e.target.value)}
        className="admin-select"
        style={{ flex: '1 1 145px', minWidth: '142px', minHeight: '38px', fontSize: '13px' }}
      >
        <option value="">All Visibility</option>
        <option value="1">Visible</option>
        <option value="0">Hidden</option>
      </select>
    </div>

    {/* Bulk Actions Bar if items selected */}
    {selectedDishIds.length > 0 && (
      <div className="admin-bulk-bar">
        <span style={{ fontSize: '13.5px', fontWeight: 600 }}>
          {selectedDishIds.length} dish(es) selected
        </span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="admin-btn admin-btn-dark-surface admin-btn-sm"
            onClick={() => onBulkAction('set_available', true)}
          >
            Mark Available
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-dark-surface admin-btn-sm"
            onClick={() => onBulkAction('set_available', false)}
          >
            Mark Sold Out
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-dark-surface admin-btn-sm"
            onClick={() => onBulkAction('set_visible', true)}
          >
            Show
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-dark-surface admin-btn-sm"
            onClick={() => onBulkAction('set_visible', false)}
          >
            Hide
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-dark-surface admin-btn-sm"
            onClick={() => onBulkAction('set_show_image', true)}
          >
            Show Photo
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-dark-surface admin-btn-sm"
            onClick={() => onBulkAction('set_show_image', false)}
          >
            Hide Photo
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-danger admin-btn-sm"
            onClick={() => onBulkAction('delete')}
          >
            Delete Selected
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-ghost admin-btn-sm"
            style={{ color: '#FFFFFF' }}
            onClick={() => setSelectedDishIds([])}
          >
            Clear
          </button>
        </div>
      </div>
    )}

    {/* Dishes View: Responsive Mobile Cards (<= 860px) OR Compact Sticky-Action Desktop Table (> 860px) */}
    {isMobileView ? (
      <div className="admin-mobile-dish-list">
        {filteredDishes.length === 0 ? (
          <div className="admin-empty-state">No dishes match current filters.</div>
        ) : (
          <>
            {visibleDishes.map((dish, idx) => {
              const catName = categories.find((c) => c.id === dish.category_id)?.name || dish.category_id;
              const rawImgUrl = dish.images?.[0]?.url;
              const imgUrl = rawImgUrl ? optimizeImageUrl(rawImgUrl, 120) : '/images/dish-placeholder.svg';
              const isSelected = selectedDishIds.includes(dish.id);
              const mainPriceLabel =
                dish.scope === 'special_only'
                  ? '—'
                  : dish.price_type === 'variants' && dish.variants?.length
                    ? formatVariantRange(dish.variants, false)
                    : `₹ ${dish.base_price}`;
              const specialPriceLabel =
                dish.price_type === 'variants' && dish.variants?.length
                  ? formatVariantRange(dish.variants, true)
                  : `₹ ${dish.special_price}`;

              return (
                <div key={dish.id} className="admin-mobile-dish-card" style={{ opacity: dish.is_visible ? 1 : 0.65 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${dish.name}`}
                      checked={isSelected}
                      style={{ marginTop: '4px', width: '16px', height: '16px' }}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedDishIds([...selectedDishIds, dish.id]);
                        else setSelectedDishIds(selectedDishIds.filter((id) => id !== dish.id));
                      }}
                    />
                    <img
                      src={imgUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      style={{ width: '50px', height: '50px', borderRadius: '8px', objectFit: 'cover', backgroundColor: '#F8EFE4', flexShrink: 0 }}
                      onError={(e) => {
                        e.currentTarget.src = '/images/dish-placeholder.svg';
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--admin-text-heading)', lineHeight: 1.3 }}>
                        {dish.name}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--admin-text-secondary)', marginTop: '2px' }}>
                        {catName}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                        <span className={`admin-badge ${dish.scope === 'special_only' ? 'admin-badge-neutral' : 'admin-badge-info'}`} style={{ fontSize: '10.5px' }}>
                          {dish.scope === 'both' ? 'Main + Special' : 'Special Only'}
                        </span>
                        {dish.tags?.includes('jain') && (
                          <span className="admin-badge admin-badge-success" style={{ fontSize: '10.5px' }}>Jain</span>
                        )}
                        {dish.badges?.map((b: string) => (
                          <span key={b} className="admin-badge admin-badge-warning" style={{ fontSize: '10.5px' }}>
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--admin-border-subtle)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12.5px' }}>
                      <span>Main: <strong>{mainPriceLabel}</strong></span>
                      <span style={{ color: 'var(--admin-accent)' }}>Special: <strong>{specialPriceLabel}</strong></span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => onToggleAvailable(dish)}
                        className={`admin-badge ${dish.is_available ? 'admin-badge-success' : 'admin-badge-danger'}`}
                        style={{ cursor: 'pointer', border: 'none', padding: '5px 9px' }}
                      >
                        {dish.is_available ? 'Available' : 'Sold Out'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleVisible(dish)}
                        className="admin-action-icon-btn"
                        aria-label={dish.is_visible ? 'Hide dish' : 'Show dish'}
                        style={{ color: dish.is_visible ? 'var(--admin-success)' : 'var(--admin-text-dim)' }}
                      >
                        {dish.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                      {onToggleDishImage && (
                        <button
                          type="button"
                          onClick={() => onToggleDishImage(dish)}
                          className="admin-action-icon-btn"
                          aria-label={dish.show_image ? 'Turn off dish photo' : 'Turn on dish photo'}
                          title={dish.show_image ? 'Dish Photo ON (click to turn off)' : 'Dish Photo OFF (click to turn on)'}
                          style={{
                            color: dish.show_image ? 'var(--admin-accent)' : 'var(--admin-text-dim)',
                            opacity: dishImagesMode === 'off' ? 0.65 : 1,
                          }}
                        >
                          {dish.show_image ? <ImageIcon size={16} /> : <ImageOff size={16} />}
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <div style={{ display: 'flex', gap: '2px' }}>
                      <button
                        type="button"
                        className="admin-action-icon-btn"
                        onClick={() => onMoveDishOrder(idx, 'up')}
                        disabled={idx === 0}
                        title="Move Up"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-icon-btn"
                        onClick={() => onMoveDishOrder(idx, 'down')}
                        disabled={idx === filteredDishes.length - 1}
                        title="Move Down"
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        className="admin-action-icon-btn"
                        onClick={() => onDuplicateDish(dish.id)}
                        title="Duplicate Dish"
                      >
                        <Copy size={15} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        onClick={() => onOpenEditDish(dish)}
                      >
                        <Edit size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="admin-action-icon-btn"
                        style={{ color: 'var(--admin-danger)' }}
                        onClick={() => onDeleteDish(dish.id, dish.name)}
                        title="Delete Dish"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="admin-card" style={{ padding: '0', marginBottom: 0 }}>
              <div className="admin-pagination-bar">
                <span style={{ fontSize: '13px', color: 'var(--admin-text-secondary)' }}>
                  Showing <strong>{visibleDishes.length}</strong> of <strong>{filteredDishes.length}</strong> dishes
                </span>
                {visibleLimit < filteredDishes.length && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      onClick={() => setVisibleLimit((prev) => prev + 50)}
                    >
                      Load Next 50
                    </button>
                    <button
                      type="button"
                      className="admin-btn admin-btn-ghost admin-btn-sm"
                      onClick={() => setVisibleLimit(filteredDishes.length)}
                    >
                      Show All ({filteredDishes.length})
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    ) : (
      <div className="admin-table-wrap">
        <table className="admin-table admin-menus-table">
          <thead>
            <tr>
              <th style={{ width: '36px' }}>
                <input
                  type="checkbox"
                  checked={selectedDishIds.length === filteredDishes.length && filteredDishes.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) setSelectedDishIds(filteredDishes.map((d) => d.id));
                    else setSelectedDishIds([]);
                  }}
                />
              </th>
              <th style={{ width: '52px' }}>Photo</th>
              <th>Name & Badges</th>
              <th>Category</th>
              <th>Main</th>
              <th>Special</th>
              <th>Scope</th>
              <th style={{ textAlign: 'center' }}>Status</th>
              <th style={{ textAlign: 'center' }}>Vis</th>
              <th style={{ textAlign: 'center' }}>Img</th>
              <th className="admin-menus-actions-cell">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredDishes.length === 0 ? (
              <tr>
                <td colSpan={11} style={{ textAlign: 'center', padding: '40px', color: 'var(--admin-text-muted)' }}>
                  No dishes match current filters.
                </td>
              </tr>
            ) : (
              visibleDishes.map((dish, idx) => {
                const catName = categories.find((c) => c.id === dish.category_id)?.name || dish.category_id;
                const rawImgUrl = dish.images?.[0]?.url;
                const imgUrl = rawImgUrl ? optimizeImageUrl(rawImgUrl, 120) : '/images/dish-placeholder.svg';
                const isSelected = selectedDishIds.includes(dish.id);

                return (
                  <tr key={dish.id} style={{ opacity: dish.is_visible ? 1 : 0.6 }}>
                    <td>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedDishIds([...selectedDishIds, dish.id]);
                          else setSelectedDishIds(selectedDishIds.filter((id) => id !== dish.id));
                        }}
                      />
                    </td>
                    <td>
                      <img
                        src={imgUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover', backgroundColor: '#F8EFE4' }}
                        onError={(e) => {
                          e.currentTarget.src = '/images/dish-placeholder.svg';
                        }}
                      />
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--admin-text-main)', lineHeight: 1.3 }}>
                        {dish.name}
                      </div>
                      <div style={{ display: 'flex', gap: '4px', marginTop: '3px', flexWrap: 'wrap' }}>
                        {dish.gravy_type && dish.gravy_type !== 'none' && (
                          <span className="admin-badge admin-badge-neutral" style={{ fontSize: '10px', textTransform: 'capitalize' }}>
                            {dish.gravy_type}
                          </span>
                        )}
                        {dish.main_ingredient && (
                          <span className="admin-badge admin-badge-neutral" style={{ fontSize: '10px' }}>
                            {dish.main_ingredient}
                          </span>
                        )}
                        {Array.isArray(dish.tags) &&
                          dish.tags
                            .filter((t: string) => String(t).trim().toLowerCase() !== 'veg')
                            .slice(0, 3)
                            .map((t: string) => (
                              <span
                                key={t}
                                className="admin-badge"
                                style={{
                                  fontSize: '10px',
                                  backgroundColor: 'var(--ds-accent-soft, #FDF0E3)',
                                  color: 'var(--ds-accent-ink, #A84F06)',
                                }}
                              >
                                {t}
                              </span>
                            ))}
                        {dish.badges?.map((b: string) => (
                          <span key={b} className="admin-badge admin-badge-info" style={{ fontSize: '10px' }}>
                            {b}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td style={{ color: 'var(--admin-text-muted)', fontSize: '12.5px' }}>{catName}</td>
                    <td style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>
                      {dish.scope === 'special_only' ? (
                        <span style={{ color: 'var(--admin-text-dim)' }}>—</span>
                      ) : dish.price_type === 'variants' && dish.variants?.length ? (
                        formatVariantRange(dish.variants, false)
                      ) : (
                        `₹ ${dish.base_price}`
                      )}
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--admin-accent)', whiteSpace: 'nowrap' }}>
                      {dish.price_type === 'variants' && dish.variants?.length
                        ? formatVariantRange(dish.variants, true)
                        : `₹ ${dish.special_price}`}
                      {dish.special_price_override !== null && dish.price_type !== 'variants' && (
                        <span style={{ fontSize: '10.5px', color: 'var(--admin-text-dim)', marginLeft: '4px' }}>
                          (Manual)
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`admin-badge ${dish.scope === 'special_only' ? 'admin-badge-neutral' : 'admin-badge-info'}`}
                        style={{ fontSize: '11px', whiteSpace: 'nowrap' }}
                      >
                        {dish.scope === 'both' ? 'Both' : 'Special'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => onToggleAvailable(dish)}
                        className={`admin-badge ${dish.is_available ? 'admin-badge-success' : 'admin-badge-danger'}`}
                        style={{ cursor: 'pointer', border: 'none', whiteSpace: 'nowrap' }}
                        title="Click to toggle Available / Sold Out"
                      >
                        {dish.is_available ? 'Available' : 'Sold Out'}
                      </button>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => onToggleVisible(dish)}
                        className="admin-action-icon-btn"
                        style={{ color: dish.is_visible ? 'var(--admin-success)' : 'var(--admin-text-dim)' }}
                        title="Click to toggle Visible / Hidden"
                      >
                        {dish.is_visible ? <Eye size={16} /> : <EyeOff size={16} />}
                      </button>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {onToggleDishImage && (
                        <button
                          type="button"
                          onClick={() => onToggleDishImage(dish)}
                          className="admin-action-icon-btn"
                          aria-label={`Toggle photo for ${dish.name}`}
                          style={{
                            color: dish.show_image ? 'var(--admin-accent)' : 'var(--admin-text-dim)',
                            opacity: dishImagesMode === 'off' ? 0.65 : 1,
                          }}
                          title={
                            dish.show_image
                              ? 'Dish Photo: ON (shown in Selected/All mode)'
                              : 'Dish Photo: OFF (click to enable for Selected mode)'
                          }
                        >
                          {dish.show_image ? <ImageIcon size={16} /> : <ImageOff size={16} />}
                        </button>
                      )}
                    </td>
                    <td className="admin-menus-actions-cell">
                      <div style={{ display: 'inline-flex', gap: '2px', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="admin-action-icon-btn"
                          onClick={() => onMoveDishOrder(idx, 'up')}
                          disabled={idx === 0}
                          title="Move Up"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="admin-action-icon-btn"
                          onClick={() => onMoveDishOrder(idx, 'down')}
                          disabled={idx === filteredDishes.length - 1}
                          title="Move Down"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          className="admin-action-icon-btn"
                          onClick={() => onDuplicateDish(dish.id)}
                          title="Duplicate Dish"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          className="admin-action-icon-btn"
                          onClick={() => onOpenEditDish(dish)}
                          title="Edit Dish"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          type="button"
                          className="admin-action-icon-btn"
                          style={{ color: 'var(--admin-danger)' }}
                          onClick={() => onDeleteDish(dish.id, dish.name)}
                          title="Delete Dish"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {filteredDishes.length > 0 && (
          <div className="admin-pagination-bar">
            <span style={{ fontSize: '13px', color: 'var(--admin-text-secondary)' }}>
              Showing <strong>{visibleDishes.length}</strong> of <strong>{filteredDishes.length}</strong> dishes
            </span>
            {visibleLimit < filteredDishes.length && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  onClick={() => setVisibleLimit((prev) => prev + 50)}
                >
                  Load Next 50
                </button>
                <button
                  type="button"
                  className="admin-btn admin-btn-ghost admin-btn-sm"
                  onClick={() => setVisibleLimit(filteredDishes.length)}
                >
                  Show All ({filteredDishes.length})
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    )}
  </div>
);
