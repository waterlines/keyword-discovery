import { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Switch, message, Modal, Descriptions, Spin, Timeline } from 'antd'
import { 
  PlayCircleOutlined, 
  PauseCircleOutlined, 
  SyncOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  LoadingOutlined,
  InfoCircleOutlined
} from '@ant-design/icons'
import { taskApi } from '../services/api'
import dayjs from 'dayjs'

const taskStatusIcons = {
  pending: <ClockCircleOutlined style={{ color: '#8c8c8c' }} />,
  running: <LoadingOutlined style={{ color: '#1890ff' }} />,
  completed: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
  failed: <CloseCircleOutlined style={{ color: '#ff4d4f' }} />
}

const taskStatusColors = {
  pending: 'default',
  running: 'processing',
  completed: 'success',
  failed: 'error'
}

const taskStatusNames = {
  pending: '待执行',
  running: '执行中',
  completed: '已完成',
  failed: '失败'
}

function Tasks() {
  const [loading, setLoading] = useState(true)
  const [tasks, setTasks] = useState([])
  const [schedulerStatus, setSchedulerStatus] = useState(null)
  const [triggering, setTriggering] = useState(false)
  const [detailModal, setDetailModal] = useState({ visible: false, task: null })

  useEffect(() => {
    loadData()
    // 每30秒刷新一次
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadData = async () => {
    try {
      const [tasksRes, schedulerRes] = await Promise.all([
        taskApi.getList(20),
        taskApi.getSchedulerStatus()
      ])
      
      if (tasksRes.success) {
        setTasks(tasksRes.data)
      }
      
      if (schedulerRes.success) {
        setSchedulerStatus(schedulerRes.data)
      }
    } catch (error) {
      message.error('加载数据失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleScheduler = async () => {
    try {
      let result
      if (schedulerStatus?.isRunning) {
        result = await taskApi.stopScheduler()
        if (result.success) {
          message.success('定时任务已停止')
        }
      } else {
        result = await taskApi.startScheduler()
        if (result.success) {
          message.success('定时任务已启动')
        }
      }
      loadData()
    } catch (error) {
      message.error('操作失败: ' + error.message)
    }
  }

  const handleTriggerManually = async () => {
    try {
      setTriggering(true)
      message.loading({ content: '正在触发任务...', key: 'trigger' })
      const result = await taskApi.trigger()
      
      if (result.success) {
        message.success({ 
          content: `任务执行完成！总计: ${result.data.total}, 筛选后: ${result.data.filtered}, 保存: ${result.data.saved}`, 
          key: 'trigger',
          duration: 5
        })
        loadData()
      }
    } catch (error) {
      message.error({ content: '触发失败: ' + error.message, key: 'trigger' })
    } finally {
      setTriggering(false)
    }
  }

  const showTaskDetail = (task) => {
    setDetailModal({ visible: true, task })
  }

  const columns = [
    {
      title: '任务ID',
      dataIndex: 'id',
      key: 'id',
      width: 100,
      ellipsis: true,
      render: (id) => id?.substring(0, 8) + '...'
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 150,
      render: (type) => {
        const typeNames = {
          'fetch_all': '获取所有平台',
          'fetch_google_trends': '获取Google Trends',
          'fetch_weibo_hot': '获取微博热搜',
          'fetch_semrush': '获取SEMrush',
          'fetch_ahrefs': '获取Ahrefs',
          'fetch_similarweb': '获取SimilarWeb',
          'fetch_wechat_index': '获取微信指数',
          'fetch_baidu_index': '获取百度指数'
        }
        return typeNames[type] || type
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag icon={taskStatusIcons[status]} color={taskStatusColors[status]}>
          {taskStatusNames[status]}
        </Tag>
      )
    },
    {
      title: '开始时间',
      dataIndex: 'started_at',
      key: 'started_at',
      width: 160,
      render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '完成时间',
      dataIndex: 'completed_at',
      key: 'completed_at',
      width: 160,
      render: (val) => val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 160,
      render: (val) => dayjs(val).format('YYYY-MM-DD HH:mm:ss')
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_, record) => (
        <Button 
          type="link" 
          icon={<InfoCircleOutlined />}
          onClick={() => showTaskDetail(record)}
        >
          详情
        </Button>
      )
    }
  ]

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
        <h1>任务管理</h1>
      </div>

      {/* 定时任务状态卡片 */}
      <Card title="定时任务" style={{ marginBottom: 24 }}>
        <Space size="large" wrap>
          <div>
            <span style={{ marginRight: 8 }}>定时任务状态：</span>
            <Switch
              checked={schedulerStatus?.isRunning}
              onChange={handleToggleScheduler}
              checkedChildren="运行中"
              unCheckedChildren="已停止"
            />
          </div>
          <div>
            <span style={{ marginRight: 8 }}>执行周期：</span>
            <Tag color="blue">{schedulerStatus?.cronExpression || '未配置'}</Tag>
          </div>
          <div>
            <span style={{ marginRight: 8 }}>任务数量：</span>
            <Tag>{schedulerStatus?.jobsCount || 0}</Tag>
          </div>
          <Button
            type="primary"
            icon={<SyncOutlined spin={triggering} />}
            onClick={handleTriggerManually}
            loading={triggering}
          >
            立即执行一次
          </Button>
        </Space>
      </Card>

      {/* 任务列表 */}
      <Card title="任务历史">
        <Table
          columns={columns}
          dataSource={tasks}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showTotal: (total) => `共 ${total} 条`
          }}
        />
      </Card>

      {/* 任务详情弹窗 */}
      <Modal
        title="任务详情"
        open={detailModal.visible}
        onCancel={() => setDetailModal({ visible: false, task: null })}
        footer={[
          <Button key="close" onClick={() => setDetailModal({ visible: false, task: null })}>
            关闭
          </Button>
        ]}
        width={700}
      >
        {detailModal.task && (
          <div>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="任务ID" span={2}>
                {detailModal.task.id}
              </Descriptions.Item>
              <Descriptions.Item label="类型">
                {detailModal.task.type}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag icon={taskStatusIcons[detailModal.task.status]} color={taskStatusColors[detailModal.task.status]}>
                  {taskStatusNames[detailModal.task.status]}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {dayjs(detailModal.task.created_at).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="开始时间">
                {detailModal.task.started_at ? dayjs(detailModal.task.started_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="完成时间">
                {detailModal.task.completed_at ? dayjs(detailModal.task.completed_at).format('YYYY-MM-DD HH:mm:ss') : '-'}
              </Descriptions.Item>
            </Descriptions>

            {detailModal.task.result && (
              <div style={{ marginTop: 16 }}>
                <h4>执行结果</h4>
                <pre style={{ 
                  background: '#f5f5f5', 
                  padding: 12, 
                  borderRadius: 4,
                  maxHeight: 200,
                  overflow: 'auto'
                }}>
                  {JSON.stringify(JSON.parse(detailModal.task.result), null, 2)}
                </pre>
              </div>
            )}

            {detailModal.task.error && (
              <div style={{ marginTop: 16 }}>
                <h4 style={{ color: '#ff4d4f' }}>错误信息</h4>
                <pre style={{ 
                  background: '#fff2f0', 
                  padding: 12, 
                  borderRadius: 4,
                  color: '#ff4d4f'
                }}>
                  {detailModal.task.error}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Tasks
