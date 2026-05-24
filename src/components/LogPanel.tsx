import React, { useEffect, useRef, useState } from 'react';
import { Tag, Button, Empty } from 'antd';
import {
  CloseOutlined, UpOutlined, DownOutlined,
} from '@ant-design/icons';
import { getTaskLogs, createTaskLogStream, type TaskLog } from '../api';

const STAGE_COLORS: Record<string, string> = {
  extract: 'blue',
  llm: 'purple',
  package: 'green',
  system: 'default',
};

interface LogPanelProps {
  taskId: string | null;
  taskName?: string;
  onClose: () => void;
}

const LogPanel: React.FC<LogPanelProps> = ({ taskId, taskName, onClose }) => {
  const [logs, setLogs] = useState<TaskLog[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [connected, setConnected] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!taskId) {
      setLogs([]);
      return;
    }

    // Load history first
    getTaskLogs(taskId).then((res) => {
      setLogs(res.data);
    }).catch(() => {});

    // Connect SSE
    const es = createTaskLogStream(taskId);
    eventSourceRef.current = es;

    es.addEventListener('log', (e) => {
      const event = JSON.parse(e.data) as TaskLog;
      setLogs((prev) => [...prev, event]);
    });

    es.addEventListener('done', () => {
      setConnected(false);
      es.close();
    });

    es.onopen = () => setConnected(true);
    es.onerror = () => {
      setConnected(false);
      es.close();
    };

    return () => {
      es.close();
      eventSourceRef.current = null;
    };
  }, [taskId]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (!collapsed) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, collapsed]);

  if (!taskId) return null;

  const formatTime = (ts: string) => {
    const d = new Date(ts);
    return d.toLocaleTimeString();
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
      background: '#fff',
      borderTop: '1px solid #d9d9d9',
      boxShadow: '0 -2px 8px rgba(0,0,0,0.1)',
      display: 'flex',
      flexDirection: 'column',
      maxHeight: collapsed ? 40 : 300,
      transition: 'max-height 0.2s ease',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 16px',
        borderBottom: collapsed ? 'none' : '1px solid #f0f0f0',
        background: '#fafafa',
        cursor: 'pointer',
        userSelect: 'none',
        minHeight: 40,
      }} onClick={() => setCollapsed(!collapsed)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontWeight: 500, fontSize: 13 }}>
            执行日志 {taskName && `- ${taskName}`}
          </span>
          {connected && (
            <Tag color="green" style={{ margin: 0, fontSize: 11 }}>实时</Tag>
          )}
        </div>
        <div>
          <Button
            type="text"
            size="small"
            icon={collapsed ? <UpOutlined /> : <DownOutlined />}
            onClick={(e) => { e.stopPropagation(); setCollapsed(!collapsed); }}
          />
          <Button
            type="text"
            size="small"
            icon={<CloseOutlined />}
            onClick={(e) => { e.stopPropagation(); onClose(); }}
          />
        </div>
      </div>

      {/* Log content */}
      {!collapsed && (
        <div style={{
          flex: 1,
          overflow: 'auto',
          padding: '8px 16px',
          fontFamily: 'Menlo, Monaco, Consolas, monospace',
          fontSize: 12,
          lineHeight: 1.8,
        }}>
          {logs.length === 0 ? (
            <Empty description="暂无日志" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            logs.map((log, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                <span style={{ color: '#999', whiteSpace: 'nowrap' }}>
                  {formatTime(log.timestamp)}
                </span>
                <Tag
                  color={STAGE_COLORS[log.stage] || 'default'}
                  style={{ margin: 0, fontSize: 11, lineHeight: '18px' }}
                >
                  {log.stage}
                </Tag>
                <span>{log.message}</span>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
};

export default LogPanel;
