import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Card, Table, Tag, Button, Upload, Tabs, Modal, Space, Popconfirm, message,
  Row, Col, Statistic, Dropdown,
} from 'antd';
import {
  DownloadOutlined, EyeOutlined, ReloadOutlined,
  DeleteOutlined, StopOutlined, InboxOutlined, ExclamationCircleOutlined,
  FileMarkdownOutlined, PictureOutlined, CodeOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import Markdown from 'react-markdown';
import {
  getTasks, getStats, uploadFile, deleteTask, retryTask, cancelTask,
  getPreview, getOutputDownloadUrl, getMarkdownDownloadUrl, getMediaDownloadUrl,
  type Task, type Stats,
} from '../api';
import LogPanel from '../components/LogPanel';

const { Dragger } = Upload;

const STATUS_MAP: Record<string, { color: string; label: string }> = {
  pending: { color: 'default', label: '排队中' },
  processing: { color: 'processing', label: '处理中' },
  done: { color: 'success', label: '已完成' },
  failed: { color: 'error', label: '失败' },
  cancelled: { color: 'warning', label: '已取消' },
};

const TaskCenter: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<Stats>({ pending: 0, processing: 0, done: 0, failed: 0, cancelled: 0 });
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [previewContent, setPreviewContent] = useState('');
  const [previewVisible, setPreviewVisible] = useState(false);
  const [errorDetail, setErrorDetail] = useState('');
  const [errorVisible, setErrorVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logTaskId, setLogTaskId] = useState<string | null>(null);
  const [logTaskName, setLogTaskName] = useState<string>('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, statsRes] = await Promise.all([
        getTasks(page, 20, statusFilter),
        getStats(),
      ]);
      setTasks(tasksRes.data.items);
      setTotal(tasksRes.data.total);
      setStats(statsRes.data);
    } catch (e) {
      message.error('获取数据失败，请检查网络连接');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  // Polling logic
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const hasActive = stats.pending > 0 || stats.processing > 0;
    if (hasActive) {
      if (!timerRef.current) {
        timerRef.current = setInterval(fetchData, 5000);
      }
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stats, fetchData]);

  const handleUpload = async (file: File) => {
    try {
      const title = file.name.replace(/\.[^.]+$/, ''); // 用文件名（去扩展名）作为 title
      await uploadFile(file, title);
      message.success(`${file.name} 已上传`);
      fetchData();
    } catch (e: any) {
      message.error(e?.response?.data?.detail || '上传失败');
    }
    return false;
  };

  const handlePreview = async (taskId: string) => {
    try {
      const res = await getPreview(taskId);
      setPreviewContent(res.data);
      setPreviewVisible(true);
    } catch {
      message.error('预览失败');
    }
  };

  const handleShowError = (error: string) => {
    setErrorDetail(error);
    setErrorVisible(true);
  };

  const handleDelete = async (taskId: string) => {
    await deleteTask(taskId);
    message.success('已删除');
    fetchData();
  };

  const handleRetry = async (taskId: string) => {
    await retryTask(taskId);
    message.success('已重新入队');
    fetchData();
  };

  const handleCancel = async (taskId: string) => {
    await cancelTask(taskId);
    message.success('已取消');
    fetchData();
  };

  const calcDuration = (record: Task): string => {
    if (!record.started_at) return '-';
    const start = new Date(record.started_at).getTime();
    const end = record.finished_at ? new Date(record.finished_at).getTime() : Date.now();
    const sec = Math.round((end - start) / 1000);
    if (sec < 60) return `${sec}秒`;
    const min = Math.floor(sec / 60);
    const remainSec = sec % 60;
    return `${min}分${remainSec}秒`;
  };

  const columns: ColumnsType<Task> = [
    { title: '文件名', dataIndex: 'filename', key: 'filename', ellipsis: true },
    { title: '类型', dataIndex: 'file_type', key: 'file_type', width: 80 },
    {
      title: '状态', dataIndex: 'status', key: 'status', width: 100,
      render: (status: string) => {
        const s = STATUS_MAP[status] || { color: 'default', label: status };
        return <Tag color={s.color}>{s.label}</Tag>;
      },
    },
    {
      title: '创建时间', dataIndex: 'created_at', key: 'created_at', width: 170,
      render: (v: string) => v ? new Date(v).toLocaleString() : '-',
    },
    {
      title: '耗时', key: 'duration', width: 100,
      render: (_, record) => calcDuration(record),
    },
    {
      title: '操作', key: 'actions', width: 260,
      render: (_, record) => (
        <Space size="small">
          {record.status === 'done' && (
            <>
              <Button size="small" icon={<EyeOutlined />} onClick={() => handlePreview(record.task_id)}>预览</Button>
              <Dropdown menu={{
                items: [
                  { key: 'all', label: '完整包', icon: <DownloadOutlined /> },
                  { key: 'md', label: 'Markdown', icon: <FileMarkdownOutlined /> },
                  { key: 'media', label: '媒体包', icon: <PictureOutlined /> },
                ],
                onClick: ({ key }) => {
                  let url = '';
                  if (key === 'all') url = getOutputDownloadUrl(record.task_id);
                  else if (key === 'md') url = getMarkdownDownloadUrl(record.task_id);
                  else if (key === 'media') url = getMediaDownloadUrl(record.task_id);
                  if (url) window.open(url, '_blank');
                },
              }}>
                <Button size="small" icon={<DownloadOutlined />}>下载</Button>
              </Dropdown>
            </>
          )}
          {record.status === 'failed' && (
            <>
              <Button size="small" icon={<ExclamationCircleOutlined />} onClick={() => handleShowError(record.error || '未知错误')}>错误</Button>
              <Button size="small" icon={<ReloadOutlined />} onClick={() => handleRetry(record.task_id)}>重试</Button>
            </>
          )}
          {record.status === 'pending' && (
            <Button size="small" icon={<StopOutlined />} onClick={() => handleCancel(record.task_id)}>取消</Button>
          )}
          {record.status === 'processing' && (
            <>
              <Button size="small" icon={<CodeOutlined />} onClick={() => { setLogTaskId(record.task_id); setLogTaskName(record.filename); }}>日志</Button>
              <Button size="small" icon={<StopOutlined />} onClick={() => handleCancel(record.task_id)}>取消</Button>
            </>
          )}
          <Popconfirm title="确认删除？" onConfirm={() => handleDelete(record.task_id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const tabItems = [
    { key: '', label: '全部' },
    { key: 'pending', label: `排队中 (${stats.pending})` },
    { key: 'processing', label: `处理中 (${stats.processing})` },
    { key: 'done', label: `已完成 (${stats.done})` },
    { key: 'failed', label: `失败 (${stats.failed})` },
    { key: 'cancelled', label: `已取消 (${stats.cancelled})` },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col flex={1}><Card><Statistic title="排队中" value={stats.pending} /></Card></Col>
        <Col flex={1}><Card><Statistic title="处理中" value={stats.processing} valueStyle={{ color: '#1890ff' }} /></Card></Col>
        <Col flex={1}><Card><Statistic title="已完成" value={stats.done} valueStyle={{ color: '#52c41a' }} /></Card></Col>
        <Col flex={1}><Card><Statistic title="失败" value={stats.failed} valueStyle={{ color: '#ff4d4f' }} /></Card></Col>
        <Col flex={1}><Card><Statistic title="已取消" value={stats.cancelled} valueStyle={{ color: '#faad14' }} /></Card></Col>
      </Row>

      <Card style={{ marginBottom: 16 }}>
        <Dragger
          multiple
          showUploadList={false}
          beforeUpload={(file) => { handleUpload(file as File); return false; }}
          accept=".pdf,.docx,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.mp4,.webm,.mov"
        >
          <p className="ant-upload-drag-icon"><InboxOutlined /></p>
          <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
          <p className="ant-upload-hint">支持 PDF、Word、Excel、图片、视频</p>
        </Dragger>
      </Card>

      <Card>
        <Tabs
          items={tabItems}
          activeKey={statusFilter || ''}
          onChange={(key) => { setStatusFilter(key || undefined); setPage(1); }}
        />
        <Table
          rowKey="task_id"
          columns={columns}
          dataSource={tasks}
          pagination={{ current: page, total, pageSize: 20, onChange: setPage }}
          loading={loading}
          size="small"
        />
      </Card>

      <Modal
        title="Markdown 预览"
        open={previewVisible}
        onCancel={() => setPreviewVisible(false)}
        footer={null}
        width={800}
      >
        <div style={{ maxHeight: 500, overflow: 'auto', fontSize: 14, lineHeight: 1.8 }}>
          <Markdown>{previewContent}</Markdown>
        </div>
      </Modal>

      <Modal
        title="错误详情"
        open={errorVisible}
        onCancel={() => setErrorVisible(false)}
        footer={null}
      >
        <pre style={{ whiteSpace: 'pre-wrap', color: '#ff4d4f', fontSize: 13 }}>
          {errorDetail}
        </pre>
      </Modal>

      <LogPanel
        taskId={logTaskId}
        taskName={logTaskName}
        onClose={() => { setLogTaskId(null); setLogTaskName(''); }}
      />
    </div>
  );
};

export default TaskCenter;
