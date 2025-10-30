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

//Đảm bảo tính ổn định và bền vững dữ liệu:

// App không crash khi không có Internet.

// Trong hàm syncData, toàn bộ quá trình đồng bộ đều được bọc trong try...catch,
// nên khi mất Internet hoặc request thất bại, app chỉ tăng biến failed++ chứ không bị crash.
// Nghĩa là nếu mất mạng, chỉ hiện log “Sync failed” mà ứng dụng vẫn chạy bình thường, dữ liệu local không bị ảnh hưởng.

// Sau khi khởi động lại, dữ liệu local vẫn tồn tại và trùng khớp với lần sync gần nhất.

// Em sử dụng SQLite để lưu categories và products, nên dữ liệu vẫn tồn tại trên thiết bị kể cả khi đóng app hoặc tắt máy.
// Khi mở lại app, dữ liệu này được đọc lại bằng:
// await db.getAllAsync("SELECT * FROM categories");
// await db.getAllAsync("SELECT * FROM products");
// Nhờ vậy, sau khi khởi động lại, dữ liệu hiển thị đúng như trước và trùng khớp với lần đồng bộ cuối cùng.

// Không xảy ra lỗi khoá ngoại khi xoá danh mục hoặc sản phẩm.

// Khi tạo bảng, em có bật ràng buộc khoá ngoại và chế độ cascade delete:
// category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE
// Ngoài ra có dòng:
// PRAGMA foreign_keys = ON;
// Nghĩa là khi xoá một danh mục, tất cả sản phẩm thuộc danh mục đó cũng tự động
// bị xoá theo, không gây lỗi “foreign key constraint failed”.

// “Cascade Delete nghĩa là khi em xóa một danh mục, tất cả sản phẩm thuộc danh mục đó sẽ tự động bị xóa theo.
// Em bật ràng buộc này bằng ON DELETE CASCADE trong bảng products, và dùng PRAGMA foreign_keys = ON để SQLite thực thi ràng buộc.
// Nhờ vậy app không bị lỗi khóa ngoại khi xóa danh mục.”
