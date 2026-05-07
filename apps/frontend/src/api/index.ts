import apiClient from './client'

export { documentsApi } from './documents'
export { wikiApi } from './wiki'
export { chatApi } from './chat'

export const trainingApi = {
  listExamples: (params?: Record<string, unknown>) =>
    apiClient.get('/training/examples', { params }).then((r) => r.data),
  createExample: (data: Record<string, unknown>) =>
    apiClient.post('/training/examples', data).then((r) => r.data),
  exportDataset: (data: Record<string, unknown>) =>
    apiClient.post('/training/datasets/export', data).then((r) => r.data),
  listDatasets: () =>
    apiClient.get('/training/datasets').then((r) => r.data),
  downloadDataset: (id: string) =>
    `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/v1/training/datasets/${id}/download`,
}

export const graphApi = {
  getGraph: (params?: Record<string, unknown>) =>
    apiClient.get('/graph', { params }).then((r) => r.data),
  getStats: () =>
    apiClient.get('/graph/stats').then((r) => r.data),
  getNodeDetail: (id: string) =>
    apiClient.get(`/graph/nodes/${id}`).then((r) => r.data),
  rebuild: () =>
    apiClient.post('/graph/rebuild').then((r) => r.data),
}

export const qualityApi = {
  getSummary: () =>
    apiClient.get('/quality/summary').then((r) => r.data),
  getEvents: (params?: Record<string, unknown>) =>
    apiClient.get('/quality/events', { params }).then((r) => r.data),
}

export const gapsApi = {
  list: (params?: Record<string, unknown>) =>
    apiClient.get('/gaps', { params }).then((r) => r.data),
  get: (id: string) =>
    apiClient.get(`/gaps/${id}`).then((r) => r.data),
  update: (id: string, data: Record<string, unknown>) =>
    apiClient.patch(`/gaps/${id}`, data).then((r) => r.data),
  resolve: (id: string) =>
    apiClient.post(`/gaps/${id}/resolve`).then((r) => r.data),
}

export const adminApi = {
  getStatus: () =>
    apiClient.get('/admin/status').then((r) => r.data),
  getHealth: () =>
    apiClient.get('/health').then((r) => r.data),
}
