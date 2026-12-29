import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../stores/authStore";

const BASE_URL = `${import.meta.env.VITE_SERVER_URL}/api/forums`;
const validId = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value);

// Only pass local API paths to axios. Query cancellation and errors are shared by all forum pages.
const request = async (path = "", options = {}) => {
  try {
    const { data } = await axios({ url: BASE_URL + path, ...options });
    if (!data.success) throw new Error(data.message || "Forum request failed.");
    return data.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || error.message || "Forum request failed.", { cause: error });
  }
};

export const useForumLabels = () => useQuery({
  queryKey: ["forumLabels"],
  queryFn: ({ signal }) => request("/labels", { signal }),
  staleTime: 60000
});

const validateFilters = ({ page, search, label, kind, status, post_id }) => {
  if ((page && (!/^[1-9]\d{0,5}$/.test(page) || Number(page) > 100000)) ||
      (search && search.length > 160) || (label && !/^[1-9]\d{0,8}$/.test(label)) ||
      (kind && !["all", "farms", "standalone"].includes(kind)) ||
      (status && !["all", "closed", "open"].includes(status)) || (post_id && !validId(post_id))) {
    throw new Error("Invalid forum filters.");
  }
};

export const useForumThreads = (params, enabled = true) => {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ["forums", "list", user, params],
    queryFn: ({ signal }) => {
      validateFilters(params);
      return request("", { params, signal });
    },
    // Hold the farm heading in place during filter changes, never across farms or accounts.
    placeholderData: (previous, query) =>
      query && query.queryKey[2] === user && query.queryKey[3].post_id === params.post_id ? previous : undefined,
    staleTime: 0, retry: false, enabled
  });
};

export const useForumThread = (id, page, comment) => {
  const { user } = useAuthStore();
  return useQuery({
    queryKey: ["forums", "thread", id, user, page, comment],
    queryFn: ({ signal }) => {
      validateFilters({ page });
      if (!validId(id) || (comment && !validId(comment))) throw new Error("Invalid discussion link.");
      return request("/" + id, { params: { page, comment: comment || undefined }, signal });
    },
    // Keep a draft mounted when paging, but never reuse permissions across users or threads.
    placeholderData: (previous, query) => query?.queryKey[2] === id && query.queryKey[3] === user ? previous : undefined,
    staleTime: 0, retry: false
  });
};

// A pasted permalink can identify a question even if it is outside the first search page.
export const useFindOriginal = (thread) => useMutation({
  mutationFn: async (input) => {
    const search = input.trim();
    if (!search) throw new Error("Enter a question title or link.");
    if (/^(https?:|\/)/i.test(search)) {
      const url = new URL(search, window.location.origin);
      const match = url.pathname.match(/^\/forums\/([a-zA-Z0-9_-]{1,100})\/?$/);
      if (![window.location.origin, "https://mcodex.org"].includes(url.origin) || url.username || url.password || !match || match[1] === "new") {
        throw new Error("Paste an MCodex question link.");
      }
      const item = await request("/" + match[1]);
      if (item.id === thread.id || item.duplicate_of || item.post_id !== thread.post_id) {
        throw new Error("Choose a different original question from this forum.");
      }
      return [item];
    }
    const params = { search, ...(thread.post_id ? { post_id: thread.post_id } : { kind: "standalone" }) };
    validateFilters(params);
    const result = await request("", { params });
    return result.threads.filter(item => item.id !== thread.id && !item.duplicate_of);
  }
});

// Mutations share cache invalidation. The server decides permissions and resulting state.
export const useForumActions = (id) => {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ method, suffix, data }) => {
      if (id !== undefined && !validId(id)) throw new Error("Invalid question.");
      return request((id ? "/" + id : "") + suffix, { method, data });
    },
    onSuccess: (_, { method, suffix }) => {
      client.invalidateQueries({ queryKey: ["staff", "forums"] });
      client.invalidateQueries({ queryKey: ["forums", "list"] });
      if (!id) return;
      const queryKey = ["forums", "thread", id];
      if (method === "delete" && !suffix) client.removeQueries({ queryKey });
      else client.invalidateQueries({ queryKey });
    }
  });
  const save = (method, suffix, data) => mutation.mutateAsync({ method, suffix, data });
  return {
    busy: mutation.isPending,
    create: data => save("post", "", data),
    update: data => save("put", "", data),
    remove: () => save("delete", ""),
    reply: data => save("post", "/comments", data),
    editReply: (commentId, data) => save("put", "/comments/" + encodeURIComponent(commentId), data),
    deleteReply: commentId => save("delete", "/comments/" + encodeURIComponent(commentId)),
    helpful: helpful => save("put", "/helpful", { helpful })
  };
};
