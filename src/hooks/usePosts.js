import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/authStore";

const BASE_URL = import.meta.env.VITE_SERVER_URL;

const fetchPosts = async (filterData, lang, signal) => {
  try {
    const response = await axios.get(`${BASE_URL}/api/posts`, {
      signal,
      params: {
        search: filterData.search,
        by: filterData.by,
        designer: filterData.designer,
        recommended: filterData.recommended || false,
        schems: filterData.schems || false,
        wdl: filterData.wdl || false,
        category: filterData.category,
        subcategory: filterData.subcategory,
        with_tags: filterData.tags.with.join(","),
        without_tags: filterData.tags.without.join(","),
        version: filterData.version,
        sort: filterData.sort,
        page: filterData.page,
        lang: lang,
        otherLang: filterData.otherLang
      }
    });

    if (!response.data.success) {
      throw new Error(response.data.message || "Failed to fetch posts");
    }
    
    return response.data.data;
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || "An error occured";
    throw new Error(errMsg);
  }
};

const fetchPost = async (postId, lang, signal) => {
  const { data } = await axios.get(`${BASE_URL}/api/posts/${postId}`, { params: { lang }, signal });
  if (!data.success) throw new Error(data.message || "Failed to fetch post");
  return data.data;
};

const fetchDownloads = async (postId) => {
  try {
    const response = await axios.get(`${BASE_URL}/api/posts/downloads/${postId}`);

    if (!response.data.success) {
      throw new Error(response.data.message || "Failed to fetch post");
    }
    
    return response.data.data;
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message || "An error occured";
    throw new Error(errMsg);
  }
};

const fetchDashboard = async (params, signal) => {
  const { data } = await axios.get(`${BASE_URL}/api/posts/dashboard`, { params, signal });
  if (!data.success) throw new Error(data.message || "Failed to fetch dashboard posts");
  return data.data;
};

const createPost = async postData => {
  const { data } = await axios.post(`${BASE_URL}/api/posts`, postData);
  if (!data.success) throw new Error(data.message);
  return data.data;
};

const createPostTranslation = async ({ postId, translationData }) => {
  const { data } = await axios.post(`${BASE_URL}/api/posts/${postId}`, translationData);
  if (!data.success) throw new Error(data.message);
  return data.data;
};

// Localhost uses a development-only Vite route. Production always calls the public API directly.
const extraApi = import.meta.env.DEV ? "/__extra" : "https://minemev.com/api";

async function fetchExtra(path, signal, params) {
  const { data } = await axios.get(extraApi + path, { params, signal, withCredentials: false });
  if (!data || typeof data !== "object") throw new Error("Invalid Extra response");
  return data;
}

export const useFetchPosts = (filterData, lang) => {
  return useQuery({
    queryKey: ["posts", filterData, lang],
    queryFn: ({ signal }) => fetchPosts(filterData, lang, signal),
    retry: 1
  });
};

export const useFetchPost = (postId, lang) => {
  const user = useAuthStore(state => state.user);
  return useQuery({
    queryKey: ["post", postId, user, lang],
    staleTime: 0,
    queryFn: ({ signal }) => fetchPost(postId, lang, signal),
    retry: (failures, error) => error.response?.status !== 404 && failures < 1,
    enabled: !!postId
  });
};

export const useFetchDownloads = (postId) => {
  const user = useAuthStore(state => state.user);
  return useQuery({
    queryKey: ["downloads", postId, user],
    staleTime: 0,
    queryFn: () => fetchDownloads(postId),
    retry: 1
  });
};

export const useFetchDashboard = (params) => {
  const user = useAuthStore(state => state.user);
  return useQuery({
    queryKey: ["dashboard", user, params],
    queryFn: ({ signal }) => fetchDashboard(params, signal),
    enabled: !!user,
    staleTime: 0,
    retry: 1,
  });
};

export function usePostRecommendation(id) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ recommended, revision }) => {
      const url = `${BASE_URL}/api/staff/posts/${encodeURIComponent(id)}/recommendation`;
      const { data } = await axios.put(url, { recommended, revision });
      return data.data;
    },
    onError: error => {
      if (error.response?.data?.code === "FORBIDDEN") useAuthStore.getState().fetchProfile();
    },
    onSettled: () => Promise.all(
      [["staff", "posts"], ["post", id], ["posts"], ["dashboard"]].map(queryKey =>
        client.invalidateQueries({ queryKey }))
    ),
  });
}

export function usePostVisibility(id) {
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  return useMutation({
    mutationFn: async unlisted => {
      const { data } = await axios.put(`${BASE_URL}/api/posts/${id}/visibility`, { unlisted });
      if (!data.success) throw new Error(data.message);
      return data.data;
    },
    onSuccess: async saved => {
      const dashboard = {
        queryKey: ["dashboard", user],
        predicate: query => query.state.data?.some(post => post.id === id),
      };
      await queryClient.cancelQueries(dashboard);
      queryClient.setQueriesData(dashboard, posts =>
        posts.map(post => post.id === id ? { ...post, unlisted: saved.unlisted } : post)
      );
      for (const queryKey of [["posts"], ["post", id], ["forums", "list"]]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

export function clearDeletedPost(queryClient, postId) {
  for (const key of ["post", "postEditor", "downloads"]) {
    queryClient.removeQueries({ queryKey: [key, postId] });
  }
  for (const queryKey of [["posts"], ["dashboard"], ["staff", "posts"], ["staff", "forums"], ["forums"]]) {
    queryClient.invalidateQueries({ queryKey });
  }
}

export const useDeletePost = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postId => axios.delete(`${BASE_URL}/api/posts/${postId}`),
    onSuccess: (_response, postId) => clearDeletedPost(queryClient, postId),
  });
};

export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPost,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["staff", "posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useCreatePostTranslation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPostTranslation,
    onSuccess: (_, { postId }) => {
      queryClient.invalidateQueries({ queryKey: ["forums"] });
      queryClient.invalidateQueries({ queryKey: ["staff", "posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
      queryClient.invalidateQueries({ queryKey: ["post", postId] });
      queryClient.invalidateQueries({ queryKey: ["postEditor", postId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function usePostEditor(id) {
  const user = useAuthStore(state => state.user);
  return useQuery({
    queryKey: ["postEditor", id, user],
    queryFn: async ({ signal }) => {
      const { data } = await axios.get(`${BASE_URL}/api/posts/${id}/edit`, { signal });
      if (!data.success) throw new Error(data.message);
      return data.data;
    },
    retry: false,
    gcTime: 0,
  });
}

export function useUpdatePost(id) {
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  return useMutation({
    mutationFn: async payload => {
      const { data } = await axios.put(`${BASE_URL}/api/posts/${id}`, payload);
      if (!data.success) throw new Error(data.message);
      return data.data;
    },
    onSuccess: saved => {
      queryClient.setQueryData(["postEditor", id, user], saved);
      for (const queryKey of [["posts"], ["dashboard"], ["forums"], ["staff", "posts"], ["post", id], ["downloads", id]]) {
        queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

export const useVote = (postId) => {
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  // Only this viewer's vote changes, but the public count changes for everyone.
  const detail = { queryKey: ["post", postId, user] };

  return useMutation({
    mutationFn: async vote => {
      const { data } = await axios.post(`${BASE_URL}/api/vote/${postId}/vote`, { vote });
      if (!data.success) throw new Error(data.message || "Failed to vote");
    },
    onMutate: async direction => {
      await queryClient.cancelQueries(detail);
      const snapshots = queryClient.getQueriesData(detail);
      queryClient.setQueriesData(detail, post => {
        if (!post) return post;
        const previous = post.vote ?? 0;
        const vote = previous === direction ? 0 : direction;
        return { ...post, vote, cached_vote_count: (post.cached_vote_count ?? 0) + vote - previous };
      });
      return snapshots;
    },
    onError: (_error, _direction, snapshots) => {
      snapshots?.forEach(([key, post]) => queryClient.setQueryData(key, post));
    },
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ["post", postId] }),
      queryClient.invalidateQueries({ queryKey: ["posts"] }),
    ]),
  });
};

export const useFetchExtraPosts = ({ page, search, sort }) => {
  const params = { page, search, sort, pagesize: 40 };
  return useQuery({
    queryKey: ["extraPosts", params],
    queryFn: ({ signal }) => fetchExtra("/search", signal, params),
    staleTime: 60_000,
    retry: 1,
  });
};

function useExtraResource(resource, vendor, postId) {
  return useQuery({
    queryKey: ["extra", resource, vendor, postId],
    queryFn: ({ signal }) => fetchExtra(`/${resource}/${encodeURIComponent(vendor)}/${encodeURIComponent(postId)}/`, signal),
    staleTime: 60_000,
    retry: 1,
  });
}

export const useFetchExtraPost = (vendor, postId) => useExtraResource("details", vendor, postId);
export const useFetchExtraDownloads = (vendor, postId) => useExtraResource("files", vendor, postId);
