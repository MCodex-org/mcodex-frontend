// Profile reads stay side-effect free. Only try to connect on an explicit
// match, then read again so the API applies the target's current access rules.
export async function resolveProfile(http, baseUrl, pendingLink) {
  const profiles = baseUrl + "/api/profiles";
  try {
    return await http.get(profiles + "/me");
  } catch (error) {
    if (pendingLink || error.response?.data?.code !== "PROFILE_LINK_REQUIRED") throw error;
  }
  await http.post(profiles + "/link/auto", {});
  return http.get(profiles + "/me");
}
