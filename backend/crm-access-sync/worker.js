async function synchronize(env, request = fetch) {
  const normalize = value => {
    const email = String(value ?? "").trim().toLowerCase();
    if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(email)) throw new Error("Invalid access email");
    return email;
  };
  if (!/^[a-f0-9]{32}$/i.test(env.CF_ACCOUNT_ID) || !/^[a-f0-9-]{36}$/i.test(env.CF_ACCESS_GROUP_ID) || !env.CF_ACCESS_GROUP_TOKEN) throw new Error("Missing Access configuration");
  const { results, success } = await env.DB.prepare("SELECT email FROM crm_users WHERE active = 1 AND removed_at IS NULL AND role IN ('admin','sales') ORDER BY email LIMIT 101").all();
  if (success !== true || !Array.isArray(results) || results.length > 100) throw new Error("Invalid Access directory snapshot");
  const expected = [...new Set([normalize(env.OWNER_EMAIL), ...results.map(r => normalize(r.email))])].sort();
  const name = "Alsama CRM - directorio sincronizado";
  const url = `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/access/groups/${env.CF_ACCESS_GROUP_ID}`;
  const call = async (method, body) => {
    const response = await request(url, { method, redirect:"manual", headers:{Authorization:`Bearer ${env.CF_ACCESS_GROUP_TOKEN}`, "Content-Type":"application/json"}, ...(body ? {body:JSON.stringify(body)} : {}) });
    if (!response.ok) throw new Error(`Access group ${method} rejected: ${response.status}`);
    const data = await response.json();
    if (!data.success || data.result?.id !== env.CF_ACCESS_GROUP_ID || data.result.name !== name) throw new Error("Unexpected Access group response");
    return data.result;
  };
  const readEmails = group => {
    if (!Array.isArray(group.include) || group.require?.length || group.exclude?.length || group.include.some(r=>Object.keys(r).length!==1 || !r.email?.email || Object.keys(r.email).length!==1)) throw new Error("Unexpected Access rule; no automatic overwrite");
    return group.include.map(r => normalize(r.email.email)).sort();
  };
  const same = a => JSON.stringify(a) === JSON.stringify(expected);
  if (same(readEmails(await call("GET")))) return {changed:false, count:expected.length};
  const updated = await call("PUT",{name, include:expected.map(email=>({email:{email}})), require:[], exclude:[]});
  if (!same(readEmails(updated))) throw new Error("Access update not verified");
  return {changed:true,count:expected.length};
}

export { synchronize };
export default {
  fetch() { return new Response(null, { status: 404 }); },
  async scheduled(_event, env) {
    const outcome = await synchronize(env);
    if (outcome.changed) console.log("Alsama Access group synced", outcome.count);
  }
};
