import { query } from '../db/connection.js';
import { cloudinaryService } from './cloudinaryService.js';

/**
 * Checks all media-owning tables for active references to each public_id.
 * Must be called AFTER the deleting/updating DB mutation has committed.
 */
export async function getReferencedPublicIds(publicIds) {
  const unique = [...new Set((publicIds || []).filter((id) => typeof id === 'string' && id.trim()))];
  const referenced = new Set();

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
