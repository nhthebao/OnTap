// app/index.tsx
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { getDB, initDB } from "./db/db";
import { syncData } from "./services/syncService";
import { LocalCategory } from "./type";

export default function Index() {
  const router = useRouter();
  const [categories, setCategories] = useState<LocalCategory[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Modal update
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<LocalCategory | null>(
    null
  );
  const [editName, setEditName] = useState("");

  const loadCategories = async () => {
    try {
      setLoading(true);
      const db = getDB();
      const rows = await db.getAllAsync(
        "SELECT * FROM categories ORDER BY name ASC"
      );
      setCategories(rows as LocalCategory[]);
    } catch (err) {
      console.warn("Load categories failed", err);
      Alert.alert("Lỗi", "Không thể đọc dữ liệu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      await initDB();
      await loadCategories();
    })();
  }, []);

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(q.trim().toLowerCase())
  );

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await syncData();
      Alert.alert(
        "Đồng bộ thành công",
        `Pushed: ${res.pushed} | Pulled: ${res.pulled} | Deleted: ${res.deleted} | Failed: ${res.failed}`,
        [{ text: "OK", onPress: loadCategories }]
      );
    } catch (err: any) {
      Alert.alert("Lỗi đồng bộ", err.message || "Kiểm tra kết nối mạng.");
    } finally {
      setSyncing(false);
    }
  };

  const openEditModal = (cat: LocalCategory) => {
    setEditingCategory(cat);
    setEditName(cat.name);
    setModalVisible(true);
  };

  const handleUpdate = async () => {
    if (!editName.trim()) {
      Alert.alert("Lỗi", "Tên danh mục không được để trống");
      return;
    }

    if (!editingCategory) return;

    try {
      const db = getDB();
      await db.runAsync("UPDATE categories SET name = ? WHERE id = ?", [
        editName.trim(),
        editingCategory.id,
      ]);
      Alert.alert("Thành công", "Cập nhật danh mục thành công!");
      setModalVisible(false);
      loadCategories();
    } catch (err) {
      Alert.alert("Lỗi", "Không thể cập nhật danh mục.");
    }
  };

  const handleDelete = (cat: LocalCategory) => {
    Alert.alert(
      "Xác nhận xóa",
      `Xóa danh mục "${cat.name}" sẽ xóa toàn bộ sản phẩm trong đó. Bạn có chắc?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              const db = getDB();
              await db.runAsync("DELETE FROM products WHERE category_id = ?", [
                cat.id,
              ]);
              await db.runAsync("DELETE FROM categories WHERE id = ?", [
                cat.id,
              ]);
              Alert.alert("Đã xóa", `"${cat.name}" và sản phẩm đã được xóa.`);
              loadCategories();
            } catch (err) {
              Alert.alert("Lỗi", "Không thể xóa danh mục.");
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Quản lý danh mục</Text>
      </View>

      {/* Search + Add */}
      <View style={styles.topRow}>
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color="#888" />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Tìm danh mục..."
            style={styles.searchInput}
          />
        </View>
        <TouchableOpacity
          onPress={() => router.push("/product/add")}
          style={styles.addBtn}
        >
          <MaterialIcons name="add" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Thêm sản phẩm</Text>
        </TouchableOpacity>
      </View>

      {/* Sync Button */}
      <TouchableOpacity
        onPress={handleSync}
        disabled={syncing}
        style={[styles.syncButton, syncing && styles.syncButtonDisabled]}
      >
        {syncing ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <MaterialIcons name="sync" size={18} color="#fff" />
        )}
        <Text style={styles.syncText}>
          {syncing ? "Đang đồng bộ..." : "Đồng bộ ngay"}
        </Text>
      </TouchableOpacity>

      {/* Table */}
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#007bff" />
          <Text style={styles.loadingText}>Đang tải danh mục...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id.toString()}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialIcons name="folder-open" size={48} color="#ccc" />
              <Text style={styles.emptyText}>
                {q ? "Không tìm thấy danh mục" : "Chưa có danh mục nào"}
              </Text>
            </View>
          }
          ListHeaderComponent={() => (
            <View style={styles.tableHeader}>
              <Text style={[styles.cell, styles.h1]}>#</Text>
              <Text style={[styles.cell, styles.h2]}>Tên danh mục</Text>
              <Text style={[styles.cell, styles.h3]}>Hành động</Text>
            </View>
          )}
          renderItem={({ item, index }) => (
            <View style={styles.row}>
              <Text style={[styles.cell, styles.h1]}>{index + 1}</Text>

              {/* Tên danh mục - nhấn để mở trang chi tiết */}
              <TouchableOpacity
                style={[styles.cell, styles.h2]}
                onPress={() => router.push(`/categories/${item.id}`)}
              >
                <Text style={styles.categoryName}>{item.name}</Text>
              </TouchableOpacity>

              {/* Hành động */}
              <View style={[styles.cell, styles.h3]}>
                {/* Nút Open - đúng như bạn yêu cầu */}
                <TouchableOpacity
                  onPress={() => router.push(`/categories/${item.id}`)}
                  style={styles.actionBtnOpen}
                >
                  <MaterialIcons name="folder-open" size={16} color="#10b981" />
                  <Text style={styles.actionTextOpen}>Open</Text>
                </TouchableOpacity>

                {/* Nút Sửa */}
                <TouchableOpacity
                  onPress={() => openEditModal(item)}
                  style={styles.actionBtnEdit}
                >
                  <MaterialIcons name="edit" size={16} color="#007bff" />
                  <Text style={styles.actionText}>Sửa</Text>
                </TouchableOpacity>

                {/* Nút Xóa */}
                <TouchableOpacity
                  onPress={() => handleDelete(item)}
                  style={styles.actionBtnDelete}
                >
                  <MaterialIcons name="delete" size={16} color="#dc3545" />
                  <Text style={styles.actionTextDelete}>Xóa</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Modal Update Category */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Chỉnh sửa danh mục</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Tên danh mục..."
              style={styles.modalInput}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.modalBtnCancel}
              >
                <Text style={styles.modalBtnText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleUpdate}
                style={styles.modalBtnSave}
              >
                <Text style={styles.modalBtnTextSave}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// === STYLES ĐẸP, ĐỒNG BỘ ===
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
    padding: 16,
  },
  header: { marginBottom: 16 },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2c3e50",
    textAlign: "center",
  },
  topRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 16,
  },
  addBtn: {
    flexDirection: "row",
    backgroundColor: "#10b981",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    gap: 6,
    shadowColor: "#10b981",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  addBtnText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  syncButton: {
    flexDirection: "row",
    backgroundColor: "#007bff",
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 16,
    shadowColor: "#007bff",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  syncButtonDisabled: { opacity: 0.7 },
  syncText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 60,
  },
  loadingText: { marginTop: 12, color: "#6c757d", fontSize: 16 },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
  },
  emptyText: {
    marginTop: 12,
    color: "#999",
    fontSize: 16,
    textAlign: "center",
  },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: "#e9ecef",
    borderRadius: 12,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 14,
    paddingHorizontal: 8,
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 8,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cell: { flex: 1, fontSize: 15 },
  h1: { flex: 0.5, fontWeight: "600", color: "#555" },
  h2: { flex: 3 },
  h3: { flex: 2.8, flexDirection: "row", justifyContent: "flex-end", gap: 6 },
  categoryName: {
    fontSize: 15,
    color: "#2c3e50",
    fontWeight: "500",
  },

  // Nút hành động
  actionBtnOpen: {
    flexDirection: "row",
    backgroundColor: "#d1fae5",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    gap: 4,
  },
  actionBtnEdit: {
    flexDirection: "row",
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    gap: 4,
  },
  actionBtnDelete: {
    flexDirection: "row",
    backgroundColor: "#fce8e6",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    gap: 4,
  },
  actionTextOpen: { color: "#10b981", fontSize: 14, fontWeight: "600" },
  actionText: { color: "#007bff", fontSize: 14, fontWeight: "600" },
  actionTextDelete: { color: "#dc3545", fontSize: 14, fontWeight: "600" },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "88%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2c3e50",
    textAlign: "center",
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#fff",
    fontSize: 16,
    marginBottom: 16,
  },
  modalButtons: { flexDirection: "row", justifyContent: "flex-end", gap: 12 },
  modalBtnCancel: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#f1f3f5",
  },
  modalBtnSave: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#007bff",
  },
  modalBtnText: { color: "#6c757d", fontWeight: "600" },
  modalBtnTextSave: { color: "#fff", fontWeight: "600" },
});
