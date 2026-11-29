import { store, json, DEFAULT_PRODUCTS } from "./_shared.mjs";
export default async () => {
  const saved = await store.get("products.json", { type:"json", consistency:"strong" });
  const products = saved || DEFAULT_PRODUCTS;
  return json({ products: products.filter(p => p.active !== false) });
};
