import axios from 'axios';

const api = axios.create({
  baseURL: '/api/v1',
});

export interface Task {
  task_id: string;
  filename: string;
  title?: string;
  file_type: string;
  status: 'pending' | 'processing' | 'done' | 'failed' | 'cancelled';
  created_at: string;
  started_at?: string;
  finished_at?: string;
  error?: string;
}

export interface TaskListResponse {
  total: number;
  items: Task[];
}

export interface Stats {
  pending: number;
  processing: number;
  done: number;
  failed: number;
  cancelled: number;
}

export interface SettingsData {
  llm?: {
    api_base?: string;
    api_key?: string;
    model?: string;
    max_concurrent?: number;
  };
  whisper?: {
    mode?: string;
    api_base?: string;
    api_key?: string;
    model?: string;
  };
  video?: {
    scene_threshold?: number;
    min_interval_sec?: number;
    max_interval_sec?: number;
  };
  worker?: {
    concurrency?: number;
  };
}

// Tasks
export const uploadFile = (file: File, title?: string) => {
  const formData = new FormData();
  formData.append('file', file);
  if (title) formData.append('title', title);
  return api.post<Task>('/tasks', formData);
};

export const getTasks = (page = 1, pageSize = 20, status?: string) =>
  api.get<TaskListResponse>('/tasks', { params: { page, page_size: pageSize, status } });

export const getTask = (taskId: string) =>
  api.get<Task>(`/tasks/${taskId}`);

export const deleteTask = (taskId: string) =>
  api.delete(`/tasks/${taskId}`);

export const retryTask = (taskId: string) =>
  api.post(`/tasks/${taskId}/retry`);

export const cancelTask = (taskId: string) =>
  api.post(`/tasks/${taskId}/cancel`);

export const getStats = () =>
  api.get<Stats>('/stats');

// Output
export const getOutputDownloadUrl = (taskId: string) =>
  `${api.defaults.baseURL}/tasks/${taskId}/output`;

export const getMarkdownDownloadUrl = (taskId: string) =>
  `${api.defaults.baseURL}/tasks/${taskId}/output/markdown`;

export const getMediaDownloadUrl = (taskId: string) =>
  `${api.defaults.baseURL}/tasks/${taskId}/output/media`;

export const getPreview = (taskId: string) =>
  api.get<string>(`/tasks/${taskId}/output/preview`, { transformResponse: [(data) => data] });

// Settings
export const getSettings = () =>
  api.get<SettingsData>('/settings');

export const updateSettings = (data: SettingsData) =>
  api.put('/settings', data);

// Task Logs
export interface TaskLog {
  timestamp: string;
  stage: string;
  message: string;
}

export const getTaskLogs = (taskId: string) =>
  api.get<TaskLog[]>(`/tasks/${taskId}/logs`);

export const createTaskLogStream = (taskId: string): EventSource => {
  return new EventSource(`/api/v1/tasks/${taskId}/logs/stream`);
};
