// app/categories/[id].tsx
import { MaterialIcons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getDB } from "../db/db";
import { LocalProduct } from "../type";

export default function CategoryProducts() {
  const { id } = useLocalSearchParams() as { id: string };
  const router = useRouter();

  const [products, setProducts] = useState<LocalProduct[]>([]);
  const [categoryName, setCategoryName] = useState("Danh mục");
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const db = getDB();

      // Load tên danh mục
      const catRows = await db.getAllAsync(
        "SELECT name FROM categories WHERE id = ?",
        [Number(id)]
      );
      if (catRows.length > 0) {
        setCategoryName((catRows[0] as any).name);
      }

      // Load sản phẩm
      const rows = await db.getAllAsync(
        "SELECT * FROM products WHERE category_id = ? AND is_deleted = 0 ORDER BY name ASC",
        [Number(id)]
      );
      setProducts(rows as LocalProduct[]);
    } catch (err) {
      console.warn(err);
      Alert.alert("Lỗi", "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [id])
  );

  const handleDelete = async (item: LocalProduct) => {
    Alert.alert(
      "Xóa sản phẩm",
      `Bạn có chắc muốn xóa "${item.name}"? (Sản phẩm sẽ bị ẩn)`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: async () => {
            try {
              const db = getDB();
              await db.runAsync(
                "UPDATE products SET is_deleted = 1 WHERE id = ?",
                [item.id]
              );
              Alert.alert("Đã xóa", `"${item.name}" đã được ẩn.`);
              loadData();
            } catch (err) {
              Alert.alert("Lỗi", "Không thể xóa sản phẩm.");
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back-ios" size={18} color="#2c3e50" />
          <Text style={styles.backText}>Quay lại</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{categoryName}</Text>
        <Text style={styles.subtitle}>{products.length} sản phẩm</Text>
      </View>

      {/* Add Button */}
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => router.push(`/product/add?categoryId=${id}`)}
      >
        <MaterialIcons name="add" size={20} color="#fff" />
        <Text style={styles.addBtnText}>Thêm sản phẩm</Text>
      </TouchableOpacity>

      {/* Content */}
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#007bff" />
          <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id.toString()}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialIcons name="inventory-2" size={56} color="#ccc" />
              <Text style={styles.emptyTitle}>Chưa có sản phẩm</Text>
              <Text style={styles.emptyText}>
                Nhấn "Thêm sản phẩm" để bắt đầu
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                {/* Hình ảnh */}
                <View style={styles.thumb}>
                  {item.image_uri ? (
                    <Image
                      source={{ uri: item.image_uri }}
                      style={styles.image}
                      resizeMode="cover"
                    />
                  ) : (
                    <MaterialIcons
                      name="image-not-supported"
                      size={32}
                      color="#aaa"
                    />
                  )}
                </View>

                {/* Thông tin */}
                <View style={styles.info}>
                  <TouchableOpacity
                    onPress={() => router.push(`/product/${item.id}`)}
                  >
                    <Text style={styles.name} numberOfLines={2}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.price}>
                    {Number(item.price).toLocaleString("vi-VN")} ₫ / {item.unit}
                  </Text>

                  {item.description ? (
                    <Text style={styles.desc} numberOfLines={2}>
                      {item.description}
                    </Text>
                  ) : (
                    <Text style={styles.noDesc}>Không có mô tả</Text>
                  )}
                </View>
              </View>

              {/* Hành động */}
              <View style={styles.actions}>
                <TouchableOpacity
                  onPress={() => router.push(`/product/edit/${item.id}`)}
                  style={styles.editBtn}
                >
                  <MaterialIcons name="edit" size={16} color="#007bff" />
                  <Text style={styles.editText}>Sửa</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleDelete(item)}
                  style={styles.deleteBtn}
                >
                  <MaterialIcons
                    name="delete-outline"
                    size={16}
                    color="#dc3545"
                  />
                  <Text style={styles.deleteText}>Xóa</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

// === STYLES ĐẸP, ĐỒNG BỘ ===
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    padding: 20,
    paddingBottom: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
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
  },
  subtitle: {
    fontSize: 15,
    color: "#6c757d",
    marginTop: 4,
  },
  addBtn: {
    flexDirection: "row",
    backgroundColor: "#10b981",
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#10b981",
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  addBtnText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#6c757d",
    fontSize: 16,
  },
  empty: {
    alignItems: "center",
    paddingTop: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#999",
    marginTop: 16,
  },
  emptyText: {
    fontSize: 14,
    color: "#aaa",
    marginTop: 8,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
  },
  thumb: {
    width: 80,
    height: 80,
    backgroundColor: "#f1f3f5",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  info: {
    flex: 1,
    paddingLeft: 14,
    justifyContent: "flex-start",
  },
  name: {
    fontSize: 17,
    fontWeight: "600",
    color: "#2c3e50",
    lineHeight: 22,
  },
  price: {
    fontSize: 15,
    color: "#16a34a",
    fontWeight: "600",
    marginTop: 4,
  },
  desc: {
    fontSize: 14,
    color: "#555",
    marginTop: 6,
    lineHeight: 18,
  },
  noDesc: {
    fontSize: 14,
    color: "#aaa",
    fontStyle: "italic",
    marginTop: 6,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
  },
  editBtn: {
    flexDirection: "row",
    backgroundColor: "#e3f2fd",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
    gap: 6,
  },
  editText: {
    color: "#007bff",
    fontWeight: "600",
    fontSize: 14,
  },
  deleteBtn: {
    flexDirection: "row",
    backgroundColor: "#fce8e6",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
    gap: 6,
  },
  deleteText: {
    color: "#dc3545",
    fontWeight: "600",
    fontSize: 14,
  },
});
