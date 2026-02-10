import { useState, useEffect } from 'react'
import { 
  Card, Form, InputNumber, Button, Switch, message, Spin, Divider, 
  Tag, Space, Modal, Input, Alert
} from 'antd'
import { 
  SaveOutlined, 
  ApiOutlined, 
  CloudServerOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlusOutlined
} from '@ant-design/icons'
import { settingsApi } from '../services/api'

const platformNames = {
  google_trends: 'Google Trends',
  semrush: 'SEMrush',
  ahrefs: 'Ahrefs',
  similarweb: 'SimilarWeb',
  wechat_index: '微信指数',
  baidu_index: '百度指数',
  weibo_hot: '微博热搜'
}

function Settings() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState(null)
  const [filterForm] = Form.useForm()
  const [feishuModal, setFeishuModal] = useState(false)
  const [testingFeishu, setTestingFeishu] = useState(false)
  const [creatingTable, setCreatingTable] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const result = await settingsApi.getAll()
      if (result.success) {
        setSettings(result.data)
        filterForm.setFieldsValue(result.data.filter)
      }
    } catch (error) {
      message.error('加载设置失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveFilter = async (values) => {
    try {
      setSaving(true)
      const result = await settingsApi.updateFilter(values)
      if (result.success) {
        message.success('筛选条件已保存')
        loadSettings()
      }
    } catch (error) {
      message.error('保存失败: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleToggleAdapter = async (platform, enabled) => {
    try {
      const result = await settingsApi.setAdapterEnabled(platform, enabled)
      if (result.success) {
        message.success(result.message)
        loadSettings()
      }
    } catch (error) {
      message.error('操作失败: ' + error.message)
    }
  }

  const handleTestFeishu = async () => {
    try {
      setTestingFeishu(true)
      const result = await settingsApi.testFeishu()
      if (result.success) {
        message.success('飞书连接成功！')
      }
    } catch (error) {
      message.error('飞书连接失败: ' + error.message)
    } finally {
      setTestingFeishu(false)
    }
  }

  const handleCreateFeishuTable = async (tableName) => {
    try {
      setCreatingTable(true)
      const result = await settingsApi.createFeishuTable(tableName)
      if (result.success) {
        message.success('飞书多维表格创建成功！')
        setFeishuModal(false)
      }
    } catch (error) {
      message.error('创建表格失败: ' + error.message)
    } finally {
      setCreatingTable(false)
    }
  }

  if (loading) {
    return (
      <div className="loading-container">
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1>设置</h1>
      </div>

      {/* 筛选条件设置 */}
      <Card title={<><ApiOutlined /> 筛选条件</>} style={{ marginBottom: 24 }}>
        <Form
          form={filterForm}
          layout="inline"
          onFinish={handleSaveFilter}
          style={{ gap: 16 }}
        >
          <Form.Item label="最小搜索量" name="minSearchVolume">
            <InputNumber min={0} max={100000} step={100} style={{ width: 150 }} />
          </Form.Item>
          <Form.Item label="最大搜索量" name="maxSearchVolume">
            <InputNumber min={0} max={1000000} step={100} style={{ width: 150 }} />
          </Form.Item>
          <Form.Item label="最小增长率(%)" name="minGrowthRate">
            <InputNumber min={0} max={500} step={5} style={{ width: 150 }} />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>
              保存
            </Button>
          </Form.Item>
        </Form>
        <Alert 
          type="info" 
          message="只有符合以上条件的关键词才会被保存到数据库和同步到飞书"
          style={{ marginTop: 16 }}
          showIcon
        />
      </Card>

      {/* 平台适配器设置 */}
      <Card title={<><CloudServerOutlined /> 平台适配器</>} style={{ marginBottom: 24 }}>
        <div style={{ display: 'grid', gap: 16 }}>
          {Object.entries(settings?.adapters || {}).map(([platform, info]) => (
            <div 
              key={platform}
              style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                padding: '12px 16px',
                background: '#fafafa',
                borderRadius: 8
              }}
            >
              <div>
                <span style={{ fontWeight: 500, marginRight: 8 }}>{info.name}</span>
                {info.configValid ? (
                  <Tag color="success" icon={<CheckCircleOutlined />}>配置有效</Tag>
                ) : (
                  <Tag color="warning" icon={<CloseCircleOutlined />}>未配置</Tag>
                )}
              </div>
              <Switch
                checked={info.enabled}
                onChange={(checked) => handleToggleAdapter(platform, checked)}
                disabled={!info.configValid}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* 飞书设置 */}
      <Card title={<><CloudServerOutlined /> 飞书配置</>} style={{ marginBottom: 24 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span>配置状态：</span>
            {settings?.feishu?.configured ? (
              <Tag color="success" icon={<CheckCircleOutlined />}>已配置</Tag>
            ) : (
              <Tag color="warning" icon={<CloseCircleOutlined />}>未配置</Tag>
            )}
          </div>
          
          {settings?.feishu?.appId && (
            <div>
              <span>App ID：</span>
              <Tag>{settings.feishu.appId}</Tag>
            </div>
          )}

          <Space>
            <Button 
              onClick={handleTestFeishu}
              loading={testingFeishu}
              disabled={!settings?.feishu?.configured}
            >
              测试连接
            </Button>
            <Button 
              icon={<PlusOutlined />}
              onClick={() => setFeishuModal(true)}
              disabled={!settings?.feishu?.configured}
            >
              创建多维表格
            </Button>
          </Space>

          <Alert
            type="info"
            message="飞书配置说明"
            description={
              <div>
                <p>请在 .env 文件中配置以下环境变量：</p>
                <ul style={{ marginBottom: 0 }}>
                  <li><code>FEISHU_APP_ID</code> - 飞书应用 ID</li>
                  <li><code>FEISHU_APP_SECRET</code> - 飞书应用密钥</li>
                  <li><code>FEISHU_APP_TOKEN</code> - 多维表格 App Token</li>
                  <li><code>FEISHU_TABLE_ID</code> - 多维表格 Table ID</li>
                </ul>
              </div>
            }
          />
        </Space>
      </Card>

      {/* 定时任务设置 */}
      <Card title="定时任务配置">
        <div style={{ marginBottom: 16 }}>
          <span>执行周期（Cron表达式）：</span>
          <Tag color="blue">{settings?.scheduler?.cron || '未配置'}</Tag>
        </div>
        <Alert
          type="info"
          message="Cron表达式说明"
          description={
            <div>
              <p>常用示例：</p>
              <ul style={{ marginBottom: 0 }}>
                <li><code>0 */2 * * *</code> - 每2小时执行一次</li>
                <li><code>0 0 * * *</code> - 每天凌晨执行</li>
                <li><code>0 9,18 * * *</code> - 每天9点和18点执行</li>
              </ul>
              <p style={{ marginTop: 8 }}>请在 .env 文件中配置 <code>SCHEDULE_CRON</code></p>
            </div>
          }
        />
      </Card>

      {/* 创建飞书表格弹窗 */}
      <Modal
        title="创建飞书多维表格"
        open={feishuModal}
        onCancel={() => setFeishuModal(false)}
        onOk={() => {
          const tableName = document.getElementById('feishu-table-name')?.value
          if (tableName) {
            handleCreateFeishuTable(tableName)
          } else {
            message.warning('请输入表格名称')
          }
        }}
        confirmLoading={creatingTable}
      >
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 8 }}>表格名称：</label>
          <Input 
            id="feishu-table-name"
            placeholder="请输入表格名称"
            defaultValue="新词发现"
          />
        </div>
        <Alert
          type="warning"
          message="注意：创建表格后，请将返回的 App Token 和 Table ID 配置到 .env 文件中"
        />
      </Modal>
    </div>
  )
}

export default Settings
