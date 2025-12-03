import { Migration } from '@mikro-orm/migrations';

export class Migration20251129300000_CleanupNegativePrices extends Migration {
  override async up(): Promise<void> {
    // OpenGraph.io returns -1 as a sentinel value when price is unavailable.
    // Previously, this was being stored in the database. Convert all -1 prices to NULL.
    this.addSql(`
      UPDATE "item"
      SET "price" = NULL
      WHERE "price" < 0;
    `);
  }

  override async down(): Promise<void> {
    // No rollback needed - we can't restore the original -1 values
    // and NULL is the correct representation for "no price"
  }
}
