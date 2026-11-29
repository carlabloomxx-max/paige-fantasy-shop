import { json, readJson, sessionCookie, clearCookie } from "./_shared.mjs";
export default async (req) => {
  if (req.method === "DELETE") return json({ok:true},200,{"set-cookie":clearCookie()});
  if (req.method !== "POST") return json({error:"Method not allowed"},405);
  const body = await readJson(req);
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured || !process.env.SESSION_SECRET) return json({error:"Admin secrets are not configured in Netlify"},503);
  if (!body || typeof body.password !== "string" || body.password !== configured) return json({error:"Incorrect password"},401);
  return json({ok:true},200,{"set-cookie":sessionCookie()});
};
