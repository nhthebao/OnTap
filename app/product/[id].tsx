// app/product/[id].tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getDB } from "../db/db";
import { LocalProduct } from "../type";

export default function ProductDetail() {
  const { id } = useLocalSearchParams() as { id: string };
  const router = useRouter();
  const [product, setProduct] = useState<LocalProduct | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const db = getDB();
      const rows = await db.getAllAsync("SELECT * FROM products WHERE id = ?", [
        Number(id),
      ]);
      setProduct((rows as LocalProduct[])[0] || null);
    } catch (err) {
      console.warn(err);
      Alert.alert("Lỗi", "Không tải được chi tiết.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  if (loading) return <ActivityIndicator style={{ marginTop: 20 }} />;

  if (!product)
    return (
      <View style={styles.container}>
        <Text>Không tìm thấy sản phẩm</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.btn}>
          <Text>Back</Text>
        </TouchableOpacity>
      </View>
    );

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={{ marginBottom: 8 }}
      >
        <Text>← Back</Text>
      </TouchableOpacity>

      <Text style={styles.title}>{product.name}</Text>
      {product.image_uri ? (
        // image_uri may be data URI — try show small preview; wrap in try/catch in real app
        <Image
          source={{ uri: product.image_uri }}
          style={styles.image}
          resizeMode="contain"
        />
      ) : null}
      <Text style={styles.price}>{product.price} ₫</Text>
      <Text style={styles.unit}>Unit: {product.unit}</Text>
      <Text style={styles.desc}>{product.description}</Text>

      <View style={{ marginTop: 16, flexDirection: "row", gap: 8 }}>
        <TouchableOpacity
          onPress={() => router.push(`/product/edit/${product.id}`)}
          style={styles.saveBtn}
        >
          <Text style={{ color: "#fff" }}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[
            styles.saveBtn,
            { backgroundColor: "#eee", paddingHorizontal: 16 },
          ]}
        >
          <Text>Cancel</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: "#fff" },
  title: { fontSize: 22, fontWeight: "700", marginBottom: 12 },
  image: {
    width: "100%",
    height: 200,
    backgroundColor: "#f4f4f4",
    marginBottom: 12,
  },
  price: { fontSize: 18, fontWeight: "600" },
  unit: { color: "#666", marginTop: 6 },
  desc: { marginTop: 8, color: "#444" },
  saveBtn: { backgroundColor: "#2563eb", padding: 12, borderRadius: 6 },
  btn: { marginTop: 12, padding: 10, backgroundColor: "#eee", borderRadius: 6 },
});
