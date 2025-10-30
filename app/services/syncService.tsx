import { getDB } from "../db/db";
import { LocalCategory, LocalProduct, SyncResult } from "../type";
import {
  deleteProduct,
  fetchCategories,
  fetchProducts,
  postCategory,
  postProduct,
  putCategory,
  putProduct,
} from "./api";

export const syncData = async (): Promise<SyncResult> => {
  const db = getDB();
  let pushed = 0,
    pulled = 0,
    deleted = 0,
    failed = 0;

  try {
    const remoteCategories = await fetchCategories();
    const remoteProducts = await fetchProducts();

    // ép kiểu dữ liệu trả về từ SQLite
    const localCategories = (await db.getAllAsync(
      "SELECT * FROM categories"
    )) as LocalCategory[];

    const localProducts = (await db.getAllAsync(
      "SELECT * FROM products"
    )) as LocalProduct[];

    // --- Sync Categories ---
    for (const local of localCategories) {
      const remote = remoteCategories.find((r) => r.id === local.remote_id);
      if (!remote) {
        const res = await postCategory({
          name: local.name,
          updateAt: local.updated_at,
        });
        await db.runAsync("UPDATE categories SET remote_id=? WHERE id=?", [
          res.data.id,
          local.id,
        ]);
        pushed++;
        // Cơ chế Last Write Wins bằng cách so sánh updated_at (trên SQLite) và updatedAt (trên mockapi.io)
      } else if (new Date(local.updated_at) > new Date(remote.updateAt)) {
        await putCategory(remote.id, {
          name: local.name,
          updateAt: local.updated_at,
        });
        pushed++;
      }
      //
    }

    // --- Sync Products ---
    for (const local of localProducts) {
      const remote = remoteProducts.find((r) => r.id === local.remote_id);
      if (local.is_deleted === 1 && remote) {
        await deleteProduct(remote.id);
        await db.runAsync("DELETE FROM products WHERE id=?", [local.id]);
        deleted++;
      } else if (!remote) {
        const res = await postProduct({
          name: local.name,
          price: String(local.price),
          unit: local.unit,
          description: local.description,
          image_uri: local.image_uri,
          category_id: String(local.category_id),
          updateAt: local.updated_at,
        });
        await db.runAsync("UPDATE products SET remote_id=? WHERE id=?", [
          res.data.id,
          local.id,
        ]);
        pushed++;
      } else if (new Date(local.updated_at) > new Date(remote.updateAt)) {
        await putProduct(remote.id, {
          name: local.name,
          price: String(local.price),
          unit: local.unit,
          description: local.description,
          image_uri: local.image_uri,
          category_id: String(local.category_id),
          updateAt: local.updated_at,
        });
        pushed++;
      }
    }

    // --- Pull from MockAPI ---
    for (const r of remoteCategories) {
      const local = localCategories.find((l) => l.remote_id === r.id);
      if (!local) {
        await db.runAsync(
          "INSERT INTO categories (name, remote_id, updated_at) VALUES (?, ?, ?)",
          [r.name, r.id, r.updateAt]
        );
        pulled++;
      }
    }

    for (const r of remoteProducts) {
      const local = localProducts.find((l) => l.remote_id === r.id);
      if (!local) {
        await db.runAsync(
          `INSERT INTO products 
            (name, price, unit, description, image_uri, category_id, remote_id, updated_at, is_deleted)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            r.name,
            parseFloat(r.price),
            r.unit,
            r.description,
            r.image_uri,
            Number(r.category_id),
            r.id,
            r.updateAt,
          ]
        );
        pulled++;
      }
    }
  } catch (err) {
    console.error("❌ Sync failed", err);
    failed++;
  }

  return { pushed, pulled, deleted, failed };
};
