import axios from "axios";
import { RemoteCategory, RemoteProduct } from "../type";

const CATEGORY_API = "https://69032335d0f10a340b22d04f.mockapi.io/categories";
const PRODUCT_API = "https://69032335d0f10a340b22d04f.mockapi.io/products";

// 🔹 Categories
export const fetchCategories = async (): Promise<RemoteCategory[]> => {
  const res = await axios.get(CATEGORY_API);
  return res.data;
};

export const postCategory = async (data: Omit<RemoteCategory, "id">) => {
  return await axios.post(CATEGORY_API, data);
};

export const putCategory = async (
  id: string,
  data: Partial<RemoteCategory>
) => {
  return await axios.put(`${CATEGORY_API}/${id}`, data);
};

// 🔹 Products
export const fetchProducts = async (): Promise<RemoteProduct[]> => {
  const res = await axios.get(PRODUCT_API);
  return res.data;
};

export const postProduct = async (data: Omit<RemoteProduct, "id">) => {
  return await axios.post(PRODUCT_API, data);
};

export const putProduct = async (id: string, data: Partial<RemoteProduct>) => {
  return await axios.put(`${PRODUCT_API}/${id}`, data);
};

export const deleteProduct = async (id: string) => {
  return await axios.delete(`${PRODUCT_API}/${id}`);
};
