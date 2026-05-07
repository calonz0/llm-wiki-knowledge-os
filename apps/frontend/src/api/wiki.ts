import apiClient from './client'

export const wikiApi = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get('/wiki', { params }).then((r) => r.data),

  reviewQueue: (params?: Record<string, unknown>) =>
    apiClient.get('/wiki/review-queue', { params }).then((r) => r.data),

  get: (id: string) =>
    apiClient.get(`/wiki/${id}`).then((r) => r.data),

  create: (data: Record<string, unknown>) =>
    apiClient.post('/wiki', data).then((r) => r.data),

  update: (id: string, data: Record<string, unknown>) =>
    apiClient.patch(`/wiki/${id}`, data).then((r) => r.data),

  approve: (id: string) =>
    apiClient.post(`/wiki/${id}/approve`).then((r) => r.data),

  reject: (id: string, reason?: string) =>
    apiClient.post(`/wiki/${id}/reject`, { reason }).then((r) => r.data),

  reindex: (id: string) =>
    apiClient.post(`/wiki/${id}/reindex`).then((r) => r.data),

  archive: (id: string) =>
    apiClient.post(`/wiki/${id}/archive`).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/wiki/${id}`).then((r) => r.data),
}
