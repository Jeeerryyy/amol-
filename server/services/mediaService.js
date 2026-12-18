import { query } from '../db/connection.js';
import { cloudinaryService } from './cloudinaryService.js';

/**
 * Checks all media-owning tables for active references to each public_id.
 * Must be called AFTER the deleting/updating DB mutation has committed.
 */
export function collectPublicIdsFromJson(value, out = new Set()) {
  if (!value || typeof value !== 'object') return out;
  if (Array.isArray(value)) {
    for (const item of value) {
      collectPublicIdsFromJson(item, out);
    }
    return out;
  }
  for (const key of ['public_id', 'image_public_id', 'fallbackPublicId', 'video_public_id', 'poster_public_id']) {
    const id = value[key];
    if (typeof id === 'string' && id.trim()) {
      out.add(id.trim());
    }
  }
  for (const nested of Object.values(value)) {
    if (nested && typeof nested === 'object') {
      collectPublicIdsFromJson(nested, out);
    }
  }
  return out;
}

export async function getReferencedPublicIds(publicIds) {
  const unique = [...new Set((publicIds || []).filter((id) => typeof id === 'string' && id.trim()))];
  const referenced = new Set();
  if (unique.length === 0) return referenced;

  let siteContentPublicIds = null;

  for (const id of unique) {
    const rows = await query(
      `SELECT (
        (SELECT COUNT(*) FROM categories WHERE image_public_id = $1) +
        (SELECT COUNT(*) FROM dish_images WHERE public_id = $1) +
        (SELECT COUNT(*) FROM popular_dishes WHERE image_public_id = $1) +
        (SELECT COUNT(*) FROM gallery_items WHERE public_id = $1) +
        (SELECT COUNT(*) FROM menus WHERE video_public_id = $1 OR poster_public_id = $1)
      ) AS count`,
      [id]
    );
    if (Number(rows?.[0]?.count || 0) > 0) {
      referenced.add(id);
      continue;
    }

    if (siteContentPublicIds === null) {
      siteContentPublicIds = new Set();
      const siteRows = await query('SELECT data FROM site_content');
      for (const row of siteRows || []) {
        try {
          const parsed = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
          collectPublicIdsFromJson(parsed, siteContentPublicIds);
        } catch {
          // Ignore malformed JSON blobs while scanning references
        }
      }
    }
    if (siteContentPublicIds.has(id)) {
      referenced.add(id);
    }
  }

  return referenced;
}

/**
 * Deletes Cloudinary assets only when no database row across menu dishes,
 * popular dishes, gallery photos, or menu videos still references the public_id.
 */
export async function deleteUnreferencedAssets(
  publicIds,
  resourceType = 'image',
  deleter = (id, type) => cloudinaryService.deleteAsset(id, type)
) {
  const unique = [...new Set((publicIds || []).filter((id) => typeof id === 'string' && id.trim()))];
  if (unique.length === 0) return [];

  const referenced = await getReferencedPublicIds(unique);
  const results = [];

  for (const id of unique) {
    if (referenced.has(id)) continue;
    try {
      const deleted = await deleter(id, resourceType);
      results.push({ id, deleted });
    } catch (err) {
      console.error(`[Media] Failed to delete Cloudinary asset ${id} (non-fatal):`, err.message);
      results.push({ id, deleted: false, error: true });
    }
  }

  return results;
}

export default { getReferencedPublicIds, deleteUnreferencedAssets };
