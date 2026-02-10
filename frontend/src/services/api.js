import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 响应拦截器
api.interceptors.response.use(
  response => response.data,
  error => {
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)

// 关键词相关API
export const keywordApi = {
  // 获取关键词列表
  getList: (params = {}) => api.get('/keywords', { params }),
  
  // 获取统计数据
  getStats: () => api.get('/keywords/stats'),
  
  // 搜索关键词
  search: (query) => api.get('/keywords/search', { params: { q: query } }),
  
  // 获取单个关键词
  getById: (id) => api.get(`/keywords/${id}`),
  
  // 更新关键词状态
  updateStatus: (id, status) => api.put(`/keywords/${id}/status`, { status }),
  
  // 更新关键词信息（分类、备注、竞争程度等）
  updateInfo: (id, data) => api.put(`/keywords/${id}`, data),
  
  // 删除关键词
  delete: (id) => api.delete(`/keywords/${id}`),
  
  // 同步到飞书
  syncToFeishu: (id) => api.post('/keywords/sync', { id }),
  
  // 手动获取关键词
  fetch: (platform) => api.post('/keywords/fetch', { platform }),
  
  // 导出关键词
  export: () => api.get('/keywords/export', { responseType: 'blob' }),
  
  // 获取关键词历史
  getHistory: (id) => api.get(`/keywords/${id}/history`),
  
  // 批量更新状态
  batchUpdateStatus: (ids, status) => api.put('/keywords/batch/status', { ids, status }),
  
  // 批量更新信息
  batchUpdateInfo: (ids, data) => api.put('/keywords/batch', { ids, data }),
  
  // 批量删除
  batchDelete: (ids) => api.post('/keywords/batch/delete', { ids }),
  
  // 批量同步到飞书
  batchSyncToFeishu: (ids) => api.post('/keywords/batch/sync', { ids })
}

// 任务相关API
export const taskApi = {
  // 获取任务列表
  getList: (limit = 10) => api.get('/tasks', { params: { limit } }),
  
  // 获取定时任务状态
  getSchedulerStatus: () => api.get('/tasks/scheduler'),
  
  // 启动定时任务
  startScheduler: () => api.post('/tasks/scheduler/start'),
  
  // 停止定时任务
  stopScheduler: () => api.post('/tasks/scheduler/stop'),
  
  // 手动触发任务
  trigger: () => api.post('/tasks/trigger')
}

// 设置相关API
export const settingsApi = {
  // 获取所有设置
  getAll: () => api.get('/settings'),
  
  // 更新筛选条件
  updateFilter: (filter) => api.put('/settings/filter', filter),
  
  // 启用/禁用适配器
  setAdapterEnabled: (platform, enabled) => api.put(`/settings/adapter/${platform}`, { enabled }),
  
  // 获取平台列表
  getPlatforms: () => api.get('/settings/platforms'),
  
  // 测试飞书连接
  testFeishu: () => api.post('/settings/feishu/test'),
  
  // 创建飞书表格
  createFeishuTable: (tableName) => api.post('/settings/feishu/create-table', { tableName })
}

export default api
