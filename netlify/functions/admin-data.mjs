import { store, json, validSession, DEFAULT_PRODUCTS } from "./_shared.mjs";
export default async (req) => {
  if (!validSession(req)) return json({error:"Unauthorized"},401);
  const saved = await store.get("products.json",{type:"json",consistency:"strong"});
  const products = saved || DEFAULT_PRODUCTS;
  const {blobs=[]} = await store.list({prefix:"orders/"});
  const orders = [];
  for (const b of blobs) {
    const o = await store.get(b.key,{type:"json",consistency:"strong"});
    if (o) orders.push(o);
  }
  orders.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  return json({products,orders});
};
