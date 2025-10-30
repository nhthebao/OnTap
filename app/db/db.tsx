import { openDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

let db: SQLiteDatabase | null = null;

export const initDB = async () => {
  db = await openDatabaseAsync("app.db");

  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      remote_id TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL CHECK(price > 0),
      unit TEXT NOT NULL,
      description TEXT,
      image_uri TEXT,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      remote_id TEXT,
      updated_at TEXT,
      is_deleted INTEGER DEFAULT 0
    );
  `);

  console.log("✅ Database initialized successfully");

  // Kiểm tra xem categories đã có dữ liệu chưa
  const result = (await db.getFirstAsync(
    "SELECT COUNT(*) as count FROM categories;"
  )) as {
    count?: number;
  };
  const count = result?.count ?? 0;

  if (count === 0) {
    console.log("🌱 Seeding categories from MockAPI...");

    // Dữ liệu mẫu từ MockAPI
    const mockCategories = [
      { id: "1", name: "Categories 1", updatedAt: "2025-07-14T20:37:33.831Z" },
      { id: "2", name: "Categories 2", updatedAt: "2025-07-01T02:58:00.572Z" },
      { id: "3", name: "Categories 3", updatedAt: "2025-07-02T01:07:25.160Z" },
      { id: "4", name: "Categories 4", updatedAt: "2025-02-16T06:15:01.267Z" },
      { id: "5", name: "Categories 5", updatedAt: "2025-07-27T15:05:15.861Z" },
    ];

    // Thêm danh mục vào SQLite
    for (const cat of mockCategories) {
      await db.runAsync(
        `INSERT INTO categories (name, remote_id, updated_at) VALUES (?, ?, ?);`,
        [cat.name, cat.id, cat.updatedAt]
      );
    }

    console.log("✅ Seeded 5 categories.");

    // Lấy lại danh sách category từ SQLite
    const categories = (await db.getAllAsync(
      "SELECT id, name FROM categories;"
    )) as {
      id: number;
      name: string;
    }[];

    // Seed 3 sản phẩm cho mỗi category
    for (const cat of categories) {
      await db.runAsync(
        `
        INSERT INTO products (name, price, unit, description, image_uri, category_id, updated_at)
        VALUES
        ('Sample Product A (${cat.name})', 10000, 'pcs', 'Demo product', '', ?, datetime('now')),
        ('Sample Product B (${cat.name})', 20000, 'pcs', 'Demo product', '', ?, datetime('now')),
        ('Sample Product C (${cat.name})', 30000, 'pcs', 'Demo product', '', ?, datetime('now'));
      `,
        [cat.id, cat.id, cat.id]
      );
    }

    console.log("✅ Seeded sample products for each category.");
  } else {
    console.log("📦 Database already has data, skipping seeding.");
  }

  return db;
};

export const getDB = () => {
  if (!db) throw new Error("Database not initialized");
  return db;
};
