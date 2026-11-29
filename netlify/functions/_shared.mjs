import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual, randomBytes } from "node:crypto";

export const store = getStore("paige-fantasy-shop");
export const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {
  status, headers: { "content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...headers }
});
export const readJson = async (req) => {
  try { return await req.json(); } catch { return null; }
};
export function sign(value) {
  return createHmac("sha256", process.env.SESSION_SECRET || "missing-secret").update(value).digest("hex");
}
export function validSession(req) {
  const cookie = req.headers.get("cookie") || "";
  const token = cookie.split(";").map(x=>x.trim()).find(x=>x.startsWith("shop_admin="))?.slice(11);
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  const expected = sign(expires);
  try { return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex")); }
  catch { return false; }
}
export function sessionCookie() {
  const expires = String(Date.now() + 8*60*60*1000);
  return `shop_admin=${expires}.${sign(expires)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`;
}
export function clearCookie() {
  return "shop_admin=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0";
}
export const newId = () => `${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;

export const DEFAULT_PRODUCTS = [
  {id:"fan-card-vip",name:"VIP Fan Card",category:"Fan Cards",price:35,currency:"USD",description:"Collectible fan membership card. Personalization and fulfilment details confirmed after ordering.",image:"",active:true},
  {id:"golf-look-01",name:"Pre-owned Golf Outfit",category:"Golf Wardrobe",price:85,currency:"USD",description:"Pre-owned golf clothing. Condition, size and measurements should be confirmed before purchase.",image:"",active:true},
  {id:"golf-cap-01",name:"Golf Cap",category:"Golf Wardrobe",price:28,currency:"USD",description:"Pre-owned golf accessory. Condition and measurements confirmed before dispatch.",image:"",active:true},
  {id:"personal-collection-01",name:"Personal Collection Item",category:"Personal Collection",price:60,currency:"USD",description:"Individually listed personal merchandise. See item-specific details and applicable shipping restrictions before purchase.",image:"",active:true}
];
