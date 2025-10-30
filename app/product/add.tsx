import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { getDB } from "../db/db";

type Category = { id: number; name: string };

export default function AddProduct() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("");
  const [desc, setDesc] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [imageUri, setImageUri] = useState("");
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  // Load danh mục 1 lần duy nhất
  useEffect(() => {
    (async () => {
      try {
        const db = getDB();
        const raw = await db.getAllAsync("SELECT id, name FROM categories");

        const cats: Category[] = Array.isArray(raw)
          ? raw
              .map((r: any) => ({
                id: Number(r.id),
                name: String(r.name ?? "").trim(),
              }))
              .filter((c) => c.name !== "")
          : [];
        setCategories(cats);

        // Chọn danh mục đầu tiên nếu có
        if (cats.length > 0 && !categoryId) {
          setCategoryId(String(cats[0].id));
        }
      } catch (err) {
        console.error("Lỗi load categories:", err);
        Alert.alert("Lỗi", "Không thể tải danh mục.");
      }
    })();
  }, []); // Chỉ chạy 1 lần

  const validate = () => {
    if (!name.trim()) return "Tên sản phẩm là bắt buộc";
    const p = Number(price);
    if (!price || isNaN(p) || p <= 0) return "Giá phải là số dương";
    if (!unit.trim()) return "Đơn vị là bắt buộc";
    if (!categoryId) return "Vui lòng chọn danh mục";
    return null;
  };

  const handleSave = async () => {
    const err = validate();
    if (err) return Alert.alert("Lỗi", err);

    setLoading(true);
    try {
      const db = getDB();
      const now = new Date().toISOString();
      await db.runAsync(
        `INSERT INTO products 
         (name, price, unit, description, image_uri, category_id, updated_at, is_deleted)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          name.trim(),
          Number(price),
          unit.trim(),
          desc.trim(),
          imageUri.trim(),
          Number(categoryId),
          now,
        ]
      );

      Alert.alert("Thành công", "Sản phẩm đã được tạo!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: any) {
      console.warn("Lỗi lưu sản phẩm:", e);
      Alert.alert("Lỗi", e.message || "Không thể tạo sản phẩm.");
    } finally {
      setLoading(false);
    }
  };

  // Lấy tên danh mục đã chọn
  const selectedCategoryName = categories.find(
    (c) => c.id === Number(categoryId)
  )?.name;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Tạo sản phẩm mới</Text>

      {/* Tên sản phẩm */}
      <Text style={styles.label}>
        Tên sản phẩm <Text style={{ color: "red" }}>*</Text>
      </Text>
      <TextInput
        placeholder="Nhập tên sản phẩm..."
        value={name}
        onChangeText={setName}
        style={styles.input}
        autoFocus
      />

      {/* Giá */}
      <Text style={styles.label}>
        Giá (VNĐ) <Text style={{ color: "red" }}>*</Text>
      </Text>
      <TextInput
        placeholder="0"
        value={price}
        onChangeText={(text) => setPrice(text.replace(/[^0-9]/g, ""))}
        keyboardType="numeric"
        style={styles.input}
      />

      {/* Đơn vị */}
      <Text style={styles.label}>
        Đơn vị <Text style={{ color: "red" }}>*</Text>
      </Text>
      <TextInput
        placeholder="VD: cái, kg, chai, hộp..."
        value={unit}
        onChangeText={setUnit}
        style={styles.input}
      />

      {/* Mô tả */}
      <Text style={styles.label}>Mô tả</Text>
      <TextInput
        placeholder="Mô tả chi tiết sản phẩm (không bắt buộc)..."
        value={desc}
        onChangeText={setDesc}
        style={[styles.input, styles.textArea]}
        multiline
        numberOfLines={3}
      />

      {/* Hình ảnh */}
      <Text style={styles.label}>Hình ảnh (URL hoặc base64)</Text>
      <TextInput
        placeholder="https://... hoặc data:image/..."
        value={imageUri}
        onChangeText={setImageUri}
        style={styles.input}
        autoCapitalize="none"
      />

      {/* Danh mục - Modal + FlatList */}
      <Text style={styles.label}>
        Danh mục <Text style={{ color: "red" }}>*</Text>
      </Text>
      <TouchableOpacity
        style={styles.selectBox}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.selectText}>
          {selectedCategoryName || "Chọn danh mục"}
        </Text>
      </TouchableOpacity>

      {/* Modal chọn danh mục */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Chọn danh mục</Text>
            <FlatList
              data={categories}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    item.id === Number(categoryId) && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    setCategoryId(String(item.id));
                    setModalVisible(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      item.id === Number(categoryId) &&
                        styles.modalItemTextSelected,
                    ]}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>Không có danh mục</Text>
              }
              style={styles.modalList}
            />
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Nút hành động */}
      <View style={styles.buttonGroup}>
        {loading ? (
          <ActivityIndicator size="large" color="#007bff" />
        ) : (
          <>
            <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
              <Text style={styles.saveButtonText}>Lưu sản phẩm</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Hủy</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );
}

// === STYLES ĐẸP + MODAL ===
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#f8f9fa",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2c3e50",
    textAlign: "center",
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#34495e",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#fff",
    fontSize: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  selectBox: {
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: "#fff",
    marginBottom: 16,
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  selectText: {
    fontSize: 16,
    color: "#333",
  },
  buttonGroup: {
    marginTop: 10,
    gap: 12,
  },
  saveButton: {
    backgroundColor: "#007bff",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#007bff",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
  cancelButton: {
    backgroundColor: "#f1f3f5",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
  },
  cancelButtonText: {
    color: "#6c757d",
    fontSize: 16,
    fontWeight: "500",
  },

  // === MODAL STYLES ===
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "88%",
    maxHeight: "75%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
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
    marginBottom: 12,
  },
  modalList: {
    maxHeight: 300,
  },
  modalItem: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalItemSelected: {
    backgroundColor: "#e3f2fd",
    borderLeftWidth: 4,
    borderLeftColor: "#007bff",
  },
  modalItemText: {
    fontSize: 16,
    color: "#333",
  },
  modalItemTextSelected: {
    color: "#007bff",
    fontWeight: "600",
  },
  emptyText: {
    textAlign: "center",
    padding: 20,
    color: "#999",
    fontStyle: "italic",
  },
  modalCloseButton: {
    marginTop: 12,
    backgroundColor: "#007bff",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  modalCloseText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});
