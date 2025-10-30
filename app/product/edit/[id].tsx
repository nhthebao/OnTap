// app/product/edit/[id].tsx
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { getDB } from "../../db/db";
import { LocalProduct } from "../../type";

type Category = { id: number; name: string };

export default function EditProduct() {
  const { id, categoryId: urlCategoryId } = useLocalSearchParams() as {
    id: string;
    categoryId?: string;
  };
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchCat, setSearchCat] = useState("");

  // Product fields
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("");
  const [desc, setDesc] = useState("");
  const [imageUri, setImageUri] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");

  // Load categories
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
      } catch (err) {
        console.error("Lỗi load categories:", err);
        Alert.alert("Lỗi", "Không thể tải danh mục.");
      }
    })();
  }, []);

  // Load product
  useEffect(() => {
    (async () => {
      if (!id || categories.length === 0) return;

      try {
        setLoading(true);
        const db = getDB();
        const rows = await db.getAllAsync(
          "SELECT * FROM products WHERE id = ?",
          [Number(id)]
        );
        const p = (rows as LocalProduct[])[0];

        if (p) {
          setName(p.name);
          setPrice(String(p.price));
          setUnit(p.unit);
          setDesc(p.description || "");
          setImageUri(p.image_uri || "");
          setCategoryId(String(p.category_id));

          // Nếu có categoryId từ URL → ưu tiên
          if (urlCategoryId && !isNaN(Number(urlCategoryId))) {
            setCategoryId(urlCategoryId);
          }
        } else {
          Alert.alert("Lỗi", "Không tìm thấy sản phẩm");
          router.back();
        }
      } catch (err) {
        console.warn(err);
        Alert.alert("Lỗi", "Không thể tải sản phẩm");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, categories, urlCategoryId]);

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

    setSaving(true);
    try {
      const db = getDB();
      const now = new Date().toISOString();
      await db.runAsync(
        `UPDATE products 
         SET name=?, price=?, unit=?, description=?, image_uri=?, category_id=?, updated_at=? 
         WHERE id=?`,
        [
          name.trim(),
          Number(price),
          unit.trim(),
          desc.trim(),
          imageUri.trim(),
          Number(categoryId),
          now,
          Number(id),
        ]
      );

      Alert.alert("Thành công", "Sản phẩm đã được cập nhật!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: any) {
      console.warn(e);
      Alert.alert("Lỗi", e.message || "Không thể cập nhật sản phẩm.");
    } finally {
      setSaving(false);
    }
  };

  const selectedCategoryName = categories.find(
    (c) => c.id === Number(categoryId)
  )?.name;

  // Lọc danh mục trong modal
  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchCat.toLowerCase())
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Đang tải...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back-ios" size={18} color="#2c3e50" />
          <Text style={styles.backText}>Quay lại</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Chỉnh sửa sản phẩm</Text>
      </View>

      {/* Hình ảnh hiện tại */}
      {imageUri ? (
        <View style={styles.imagePreview}>
          <Image source={{ uri: imageUri }} style={styles.previewImg} />
          <TouchableOpacity
            style={styles.clearImageBtn}
            onPress={() => setImageUri("")}
          >
            <MaterialIcons name="close" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.noImage}>
          <MaterialIcons name="image" size={40} color="#ccc" />
          <Text style={styles.noImageText}>Chưa có hình ảnh</Text>
        </View>
      )}

      {/* Tên sản phẩm */}
      <Text style={styles.label}>Tên sản phẩm *</Text>
      <TextInput
        placeholder="Nhập tên sản phẩm..."
        value={name}
        onChangeText={setName}
        style={styles.input}
        autoFocus
      />

      {/* Giá */}
      <Text style={styles.label}>Giá (VNĐ) *</Text>
      <TextInput
        placeholder="0"
        value={price}
        onChangeText={(text) => setPrice(text.replace(/[^0-9]/g, ""))}
        keyboardType="numeric"
        style={styles.input}
      />

      {/* Đơn vị */}
      <Text style={styles.label}>Đơn vị *</Text>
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

      {/* Hình ảnh (URL) */}
      <Text style={styles.label}>Hình ảnh (URL hoặc base64)</Text>
      <TextInput
        placeholder="https://... hoặc data:image/..."
        value={imageUri}
        onChangeText={setImageUri}
        style={styles.input}
        autoCapitalize="none"
      />

      {/* Danh mục */}
      <Text style={styles.label}>Danh mục *</Text>
      <TouchableOpacity
        style={styles.selectBox}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.selectText}>
          {selectedCategoryName || "Chọn danh mục"}
        </Text>
        <MaterialIcons name="arrow-drop-down" size={24} color="#888" />
      </TouchableOpacity>

      {/* Modal chọn danh mục */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Chọn danh mục</Text>

            {/* Tìm kiếm */}
            <View style={styles.searchContainer}>
              <MaterialIcons name="search" size={20} color="#888" />
              <TextInput
                placeholder="Tìm danh mục..."
                value={searchCat}
                onChangeText={setSearchCat}
                style={styles.searchInput}
              />
            </View>

            <FlatList
              data={filteredCategories}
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
                    setSearchCat("");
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
                <Text style={styles.emptyText}>
                  {searchCat ? "Không tìm thấy" : "Không có danh mục"}
                </Text>
              }
              style={styles.modalList}
            />

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => {
                setModalVisible(false);
                setSearchCat("");
              }}
            >
              <Text style={styles.modalCloseText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Nút hành động */}
      <View style={styles.buttonGroup}>
        {saving ? (
          <ActivityIndicator size="large" color="#007bff" />
        ) : (
          <>
            <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
              <MaterialIcons name="save" size={18} color="#fff" />
              <Text style={styles.saveButtonText}>Lưu thay đổi</Text>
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

// === STYLES ĐỒNG BỘ, ĐẸP ===
const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    backgroundColor: "#f8f9fa",
  },
  header: {
    marginBottom: 20,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  backText: {
    fontSize: 16,
    color: "#2c3e50",
    marginLeft: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2c3e50",
    textAlign: "center",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8f9fa",
  },
  loadingText: {
    marginTop: 12,
    color: "#6c757d",
    fontSize: 16,
  },
  imagePreview: {
    position: "relative",
    alignSelf: "center",
    marginBottom: 16,
  },
  previewImg: {
    width: 120,
    height: 120,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  clearImageBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 14,
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  noImage: {
    alignItems: "center",
    padding: 24,
    backgroundColor: "#f1f3f5",
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderStyle: "dashed",
  },
  noImageText: {
    marginTop: 8,
    color: "#aaa",
    fontSize: 14,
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: "#fff",
    marginBottom: 16,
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
    marginTop: 20,
    gap: 12,
  },
  saveButton: {
    flexDirection: "row",
    backgroundColor: "#007bff",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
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

  // === MODAL ===
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    width: "88%",
    maxHeight: "80%",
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#ddd",
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    marginLeft: 8,
    fontSize: 16,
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
