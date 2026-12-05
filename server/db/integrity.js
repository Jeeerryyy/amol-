import { query } from './connection.js';

/**
 * Non-blocking diagnostic check for orphaned relational rows across SQLite and PostgreSQL.
 */
export async function checkRelationalIntegrity() {
  const [orphanedImages] = await query(
    'SELECT COUNT(*) AS count FROM dish_images WHERE dish_id NOT IN (SELECT id FROM dishes)'
  );
  const [orphanedVariants] = await query(
    'SELECT COUNT(*) AS count FROM dish_variants WHERE dish_id NOT IN (SELECT id FROM dishes)'
  );
  const [orphanedDishCategories] = await query(
    'SELECT COUNT(*) AS count FROM dishes WHERE deleted_at IS NULL AND category_id NOT IN (SELECT id FROM categories)'
  );

  const report = {
    orphanedDishImages: Number(orphanedImages?.count || 0),
    orphanedDishVariants: Number(orphanedVariants?.count || 0),
    activeDishesWithMissingCategory: Number(orphanedDishCategories?.count || 0),
  };

  const hasIssues = Object.values(report).some((n) => n > 0);
  if (hasIssues) {
    console.warn('[Integrity Audit] Orphaned rows detected:', report);
  }
  return report;
}

export default { checkRelationalIntegrity };
