import React, { useEffect, useState } from 'react';
import { Card, Form, Input, InputNumber, Select, Slider, Button, Tabs, message } from 'antd';
import { getSettings, updateSettings, type SettingsData } from '../api';

const Settings: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await getSettings();
      form.setFieldsValue(flattenSettings(res.data));
    } catch {
      message.error('加载配置失败');
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      const values = form.getFieldsValue();
      const payload = unflattenSettings(values);
      await updateSettings(payload);
      message.success('配置已保存');
    } catch {
      message.error('保存失败');
    } finally {
      setLoading(false);
    }
  };

  const tabItems = [
    {
      key: 'llm',
      label: 'LLM',
      children: (
        <>
          <Form.Item label="API 地址" name="llm_api_base">
            <Input placeholder="https://api.openai.com/v1" />
          </Form.Item>
          <Form.Item label="API 密钥" name="llm_api_key">
            <Input.Password placeholder="sk-..." />
          </Form.Item>
          <Form.Item label="模型" name="llm_model">
            <Input placeholder="gpt-4o" />
          </Form.Item>
          <Form.Item label="最大并发数" name="llm_max_concurrent">
            <InputNumber min={1} max={10} />
          </Form.Item>
        </>
      ),
    },
    {
      key: 'whisper',
      label: 'Whisper',
      children: (
        <>
          <Form.Item label="模式" name="whisper_mode">
            <Select options={[{ value: 'api', label: 'API' }, { value: 'local', label: '本地' }]} />
          </Form.Item>
          <Form.Item label="API 地址" name="whisper_api_base">
            <Input placeholder="https://api.openai.com/v1" />
          </Form.Item>
          <Form.Item label="API 密钥" name="whisper_api_key">
            <Input.Password placeholder="sk-..." />
          </Form.Item>
          <Form.Item label="模型" name="whisper_model">
            <Input placeholder="whisper-1" />
          </Form.Item>
        </>
      ),
    },
    {
      key: 'video',
      label: '视频解析',
      children: (
        <>
          <Form.Item label="场景检测阈值" name="video_scene_threshold">
            <Slider min={0.1} max={1.0} step={0.05} />
          </Form.Item>
          <Form.Item label="最小截图间隔(秒)" name="video_min_interval_sec">
            <InputNumber min={1} max={60} />
          </Form.Item>
          <Form.Item label="最大截图间隔(秒)" name="video_max_interval_sec">
            <InputNumber min={10} max={300} />
          </Form.Item>
        </>
      ),
    },
    {
      key: 'worker',
      label: 'Worker',
      children: (
        <Form.Item label="并发数" name="worker_concurrency">
          <InputNumber min={1} max={10} />
        </Form.Item>
      ),
    },
  ];

  return (
    <Card title="系统设置">
      <Form form={form} layout="vertical" style={{ maxWidth: 600 }}>
        <Tabs items={tabItems} />
        <Form.Item style={{ marginTop: 16 }}>
          <Button type="primary" onClick={handleSave} loading={loading}>
            保存配置
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

function flattenSettings(data: SettingsData): Record<string, any> {
  return {
    llm_api_base: data.llm?.api_base,
    llm_api_key: data.llm?.api_key,
    llm_model: data.llm?.model,
    llm_max_concurrent: data.llm?.max_concurrent,
    whisper_mode: data.whisper?.mode,
    whisper_api_base: data.whisper?.api_base,
    whisper_api_key: data.whisper?.api_key,
    whisper_model: data.whisper?.model,
    video_scene_threshold: data.video?.scene_threshold,
    video_min_interval_sec: data.video?.min_interval_sec,
    video_max_interval_sec: data.video?.max_interval_sec,
    worker_concurrency: data.worker?.concurrency,
  };
}

function unflattenSettings(values: Record<string, any>): SettingsData {
  return {
    llm: {
      api_base: values.llm_api_base,
      api_key: values.llm_api_key,
      model: values.llm_model,
      max_concurrent: values.llm_max_concurrent,
    },
    whisper: {
      mode: values.whisper_mode,
      api_base: values.whisper_api_base,
      api_key: values.whisper_api_key,
      model: values.whisper_model,
    },
    video: {
      scene_threshold: values.video_scene_threshold,
      min_interval_sec: values.video_min_interval_sec,
      max_interval_sec: values.video_max_interval_sec,
    },
    worker: {
      concurrency: values.worker_concurrency,
    },
  };
}

export default Settings;
