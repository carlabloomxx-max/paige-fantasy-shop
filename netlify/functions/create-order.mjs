import { store, json, readJson, newId, DEFAULT_PRODUCTS } from "./_shared.mjs";

const methods = ["PayPal", "Cash App", "Zelle", "Bitcoin (BTC)", "USDT (TRC20)", "USDT (ERC20)"];
export default async (req) => {
  if (req.method !== "POST") return json({error:"Method not allowed"},405);
  const body = await readJson(req);
  if (!body || !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) return json({error:"Invalid cart"},400);
  if (!body.customer || !body.customer.name || !body.customer.email || !body.customer.address || !body.customer.country) return json({error:"Complete your name, email and shipping address"},400);
  if (!methods.includes(body.paymentMethod)) return json({error:"Choose a valid payment method"},400);

  const products = await store.get("products.json", {type:"json", consistency:"strong"}) || DEFAULT_PRODUCTS;
  const safeItems = [];
  for (const item of body.items) {
    const p = products.find(x => x.id === item.id && x.active !== false);
    const qty = Math.max(1, Math.min(10, Number(item.quantity)||1));
    if (!p) return json({error:"A product in your cart is no longer available"},400);
    safeItems.push({id:p.id, name:p.name, price:Number(p.price), quantity:qty});
  }
  const total = safeItems.reduce((sum,x)=>sum+x.price*x.quantity,0);
  const id = newId();
  const order = {
    id, createdAt:new Date().toISOString(), status:"pending",
    customer:{
      name:String(body.customer.name).slice(0,100), email:String(body.customer.email).slice(0,160),
      address:String(body.customer.address).slice(0,300), city:String(body.customer.city||"").slice(0,100),
      postalCode:String(body.customer.postalCode||"").slice(0,40), country:String(body.customer.country).slice(0,100)
    },
    items:safeItems, total, currency:"USD", paymentMethod:body.paymentMethod
  };
  await store.set(`orders/${id}.json`, JSON.stringify(order), { onlyIfNew:true });
  return json({orderId:id, total, currency:"USD", paymentMethod:body.paymentMethod});
};
