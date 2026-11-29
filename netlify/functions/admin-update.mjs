
import { store, json, readJson, validSession } from "./_shared.mjs";

export default async (req) => {
  if (!validSession(req)) return json({error:"Unauthorized"},401);
  if (req.method !== "POST") return json({error:"Method not allowed"},405);

  const body = await readJson(req);
  if (!body) return json({error:"Invalid request"},400);

  if (body.action === "status") {
    const key = `orders/${String(body.orderId||"").replace(/[^A-Z0-9-]/gi,"")}.json`;
    const order = await store.get(key,{type:"json",consistency:"strong"});
    if (!order) return json({error:"Order not found"},404);
    if (!["pending","paid","processing","shipped","completed","cancelled"].includes(body.status)) return json({error:"Invalid status"},400);
    order.status = body.status;
    order.updatedAt = new Date().toISOString();
    await store.set(key,JSON.stringify(order));
    return json({ok:true});
  }

  if (body.action === "products") {
    if (!Array.isArray(body.products) || body.products.length > 200) return json({error:"Invalid products"},400);

    const products = body.products.map(p=>({
      id:String(p.id||"").slice(0,80),
      name:String(p.name||"").slice(0,120),
      category:String(p.category||"").slice(0,80),
      price:Math.max(0,Number(p.price)||0),
      currency:"USD",
      description:String(p.description||"").slice(0,1000),
      image:(()=>{
        const img = String(p.image||"").trim();
        return (img.startsWith("https://") || img.startsWith("/images/")) ? img.slice(0,1000) : "";
      })(),
      active:p.active !== false
    }));

    if (products.some(p=>!p.id || !p.name)) return json({error:"Every product needs an ID and name"},400);

    await store.set("products.json",JSON.stringify(products));
    return json({ok:true});
  }

  return json({error:"Unknown action"},400);
};
