import { create } from "zustand";
import axios from "axios";
import { resolveProfile } from "../lib/resolveProfile";
import { readProfileLink, saveProfileLink, clearProfileLink } from "../lib/profileLink";
import SuperTokens from 'supertokens-web-js';
import SupertokensConfig from "../utils/SupertokensConfig";
import Session from "supertokens-web-js/recipe/session";
import { signUp, signIn } from "supertokens-web-js/recipe/emailpassword";
import { getAuthorisationURLWithQueryParamsAndSetState, getStateAndOtherInfoFromStorage, signInAndUp } from "supertokens-web-js/recipe/thirdparty";

const SERVER_URL = import.meta.env.VITE_SERVER_URL;

export const useAuthStore = create((set, get) => ({
  initialized: false,
  banned: false,
  needsVerification: false,
  user: null,
  profile: null,
  authLoading: true,
  profileLoading: false,
  profileError: false,
  linkRequired: false,
  pendingLink: readProfileLink(),
  error: null,

  initialize: async () => {
    if (!get().initialized) {
      SuperTokens.init(SupertokensConfig());
      set({ initialized: true });
    }
    if (!await Session.doesSessionExist()) {
      set({ user: null, banned: false, needsVerification: false, profile: null, profileError: false, authLoading: false });
      return false;
    }
    const user = await Session.getUserId();
    set({ user, banned: false, needsVerification: false, profile: null, profileLoading: true });
    await get().fetchProfile();
    set({ authLoading: false });
    return true;
  },

  authenticate: async (email, password, registering) => {
    const submit = registering ? signUp : signIn;
    const response = await submit({
      formFields: [{ id: "email", value: email }, { id: "password", value: password }],
    });
    if (response.status === "FIELD_ERROR") return { error: response.formFields[0]?.error };
    if (response.status !== "OK") return { code: response.status, error: response.reason };
    return { success: await get().initialize() };
  },

  logout: async () => {
    await Session.signOut();
    if (get().pendingLink) get().cancelLink();
    set({ user: null, banned: false, needsVerification: false, profile: null, linkRequired: false, profileError: false, error: null });
  },

  startLink: async () => {
    const { data } = await axios.post(`${SERVER_URL}/api/profiles/link/start`);
    const pendingLink = saveProfileLink(data.data);
    try {
      await Session.signOut();
    } catch (err) {
      clearProfileLink();
      throw err;
    }
    set({ user: null, linkRequired: false, pendingLink });
  },

  confirmLink: async () => {
    const { token, method } = get().pendingLink;
    await axios.post(`${SERVER_URL}/api/profiles/link/confirm`, { token, method, accountId: get().profile.id });
    get().cancelLink();
  },

  cancelLink: () => {
    clearProfileLink();
    set({ pendingLink: null });
  },

  socialSignIn: async (provider, returnTo) => {
    const authUrl = await getAuthorisationURLWithQueryParamsAndSetState({
      thirdPartyId: provider,
      frontendRedirectURI: `${window.location.origin}/auth/callback/${provider}`,
      userContext: { returnTo },
    });
    window.location.assign(authUrl);
  },

  handleOAuthCallback: async () => {
    let returnTo;
    try {
      returnTo = getStateAndOtherInfoFromStorage()?.returnTo;
      const response = await signInAndUp();
      if (response.status === "OK" && await get().initialize()) return { success: true, returnTo };
    } catch {
      // The callback page offers a fresh sign-in attempt with the original destination.
    }
    return { success: false, returnTo };
  },

  fetchProfile: async () => {
    set({ profileLoading: true, profileError: false, linkRequired: false });
    try {
      const { data } = await resolveProfile(axios, SERVER_URL, get().pendingLink);
      if (!data.success || !data.data) throw new Error("Missing profile");
      set({ user: data.data.id, needsVerification: false, profile: data.data, banned: false, error: null });
    } catch (err) {
      // A failed request must not turn an existing account into a new profile.
      if (get().needsVerification) return;
      const code = err.response?.data?.code;
      const linkRequired = code === "PROFILE_LINK_REQUIRED";
      set({ profile: null, linkRequired, profileError: !linkRequired && code !== "PROFILE_NOT_FOUND" });
    } finally {
      set({ profileLoading: false });
    }
  },

  createProfile: async (profileData) => {
    try {
      const { data } = await axios.post(`${SERVER_URL}/api/profiles`, profileData);
      if (data.success) set({ profile: data.data, profileError: false, error: null });
      return data;
    } catch (err) {
      if (err.response?.data?.code === "PROFILE_LINK_REQUIRED") await get().fetchProfile();
      return { success: false, code: err.response?.data?.code };
    }
  },

  updateProfile: async (changes) => {
    try {
      const { data } = await axios.put(`${SERVER_URL}/api/profiles`, changes);
      if (!data.success) return { success: false, code: data.code };
      set({ profile: { ...data.data, access: get().profile?.access }, error: null });
      return data;
    } catch (err) {
      return { success: false, code: err.response?.data?.code };
    }
  }
}));
