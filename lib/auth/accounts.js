const { authRequest, bodyObject, json, sameOrigin, text, fail } = require("../_supabase");
const { session, savedAccounts, saveAccount, forgetAccount, setSessionCookies, profileById, ensureAdminProfile, publicUser } = require("../_auth");

const renew = (refresh) => authRequest("token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: refresh }) });

// Cierra en Supabase la sesión guardada de una cuenta, solo la de este aparato.
async function revokeSaved(account) {
  try {
    const renewed = await renew(account.refresh);
    await authRequest("logout?scope=local", { method: "POST", headers: { Authorization: `Bearer ${renewed.access_token}` } });
  } catch (_) {}
}

// Las cuentas de este aparato: verlas, cambiar a una o quitarla.
module.exports = async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) return json(res, 405, { message: "Método no permitido." });
  if (req.method === "POST" && !sameOrigin(req)) return json(res, 403, { message: "Solicitud no permitida." });
  try {
    const saved = savedAccounts(req);
    if (req.method === "GET") {
      const current = await session(req, res);
      return json(res, 200, {
        ok: true,
        actual: current ? { id: current.profile.id, name: current.profile.display_name, email: current.profile.email } : null,
        guardadas: saved.filter((item) => item.id !== current?.profile.id).map(({ id, name, email }) => ({ id, name, email }))
      });
    }

    const body = bodyObject(req);
    const target = saved.find((item) => item.id === text(body.id, 80));
    if (!target) throw Object.assign(new Error("Esa cuenta ya no está en este aparato."), { statusCode: 404, code: "account_missing" });

    if (body.op === "quitar") {
      await revokeSaved(target);
      forgetAccount(req, res, target.id);
      return json(res, 200, { ok: true });
    }
    if (body.op !== "cambiar") throw Object.assign(new Error("Acción no permitida."), { statusCode: 400 });

    const current = await session(req, res);
    let renewed;
    try { renewed = await renew(target.refresh); }
    catch (error) {
      if (![400, 401, 403].includes(Number(error?.statusCode))) throw error;
      forgetAccount(req, res, target.id);
      return json(res, 401, { ok: false, error: "account_expired", email: target.email, message: "Por seguridad, escribí de nuevo la contraseña de esta cuenta." });
    }
    const user = renewed.user;
    const profile = user?.id === target.id ? (await profileById(user.id) || await ensureAdminProfile(user)) : null;
    forgetAccount(req, res, target.id);
    if (!profile) throw Object.assign(new Error("Esta cuenta ya no tiene acceso a Ordy."), { statusCode: 403 });
    if (current && current.profile.id !== profile.id) saveAccount(req, res, current);
    setSessionCookies(req, res, renewed, profile.role === "admin" ? 7 : 30);
    return json(res, 200, { ok: true, user: publicUser(profile) });
  } catch (error) { return fail(res, error); }
};
module.exports.revokeSaved = revokeSaved;
