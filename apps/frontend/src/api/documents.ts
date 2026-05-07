import apiClient from './client'

export const documentsApi = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get('/documents', { params }).then((r) => r.data),

  get: (id: string) =>
    apiClient.get(`/documents/${id}`).then((r) => r.data),

  upload: (file: File, category?: string) => {
    const fd = new FormData()
    fd.append('file', file)
    if (category) fd.append('category', category)
    return apiClient.post('/documents/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data)
  },

  reprocess: (id: string) =>
    apiClient.post(`/documents/${id}/reprocess`).then((r) => r.data),

  generateWiki: (id: string) =>
    apiClient.post(`/documents/${id}/generate-wiki`).then((r) => r.data),

  delete: (id: string) =>
    apiClient.delete(`/documents/${id}`).then((r) => r.data),
}
