const { authRequest, bodyObject, json, sameOrigin, fail } = require("../_supabase");
const { requireUser, clearSessionCookies, savedAccounts, forgetAccount } = require("../_auth");
const { revokeSaved } = require("./accounts");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { message: "Método no permitido." });
  if (!sameOrigin(req)) return json(res, 403, { message: "Solicitud no permitida." });
  try {
    const current = await requireUser(req, res);
    // Solo este aparato: otra persona con la misma cuenta sigue adentro.
    await authRequest("logout?scope=local", { method: "POST", headers: { Authorization: `Bearer ${current.accessToken}` } });
  } catch (error) {
    if (error?.code === "account_changed") return fail(res, error);
  }
  clearSessionCookies(req, res);
  if (bodyObject(req).todas === true) {
    const saved = savedAccounts(req);
    saved.forEach((item) => forgetAccount(req, res, item.id));
    await Promise.all(saved.map(revokeSaved));
  }
  return json(res, 200, { ok: true });
};
