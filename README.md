# distill-knowledge-web

distill-knowledge-server 的前端界面，基于 React + Ant Design + Vite。

## 功能

- 任务中心：文件上传、任务队列管理、状态监控、结果下载
- 设置页面：LLM / Whisper / 视频处理 / 并发参数配置

## 快速开始

```bash
npm install
npm run dev
```

开发服务器默认运行在 `http://localhost:5173`，API 请求代理到 `http://localhost:8000`。

## 构建

```bash
npm run build
```

产物输出到 `dist/` 目录。
