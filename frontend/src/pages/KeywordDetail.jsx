import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Card, Button, Descriptions, Tag, Spin, message, Modal, Input, Select,
  Row, Col, Statistic, Divider, Table, Empty
} from 'antd'
import {
  ArrowLeftOutlined,
  EditOutlined,
  SyncOutlined,
  CloudUploadOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  MinusOutlined,
  HistoryOutlined
} from '@ant-design/icons'
import { keywordApi } from '../services/api'
import dayjs from 'dayjs'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

const { TextArea } = Input
const { Option } = Select

const platformColors = {
  google_trends: '#4285f4',
  semrush: '#ff6b35',
  ahrefs: '#ff6b35',
  similarweb: '#3b5998',
  wechat_index: '#07c160',
  baidu_index: '#2932e1',
  weibo_hot: '#e6162d'
}

const platformNames = {
  google_trends: 'Google Trends',
  semrush: 'SEMrush',
  ahrefs: 'Ahrefs',
  similarweb: 'SimilarWeb',
  wechat_index: '微信指数',
  baidu_index: '百度指数',
  weibo_hot: '微博热搜'
}

const statusColors = {
  pending: 'warning',
  processed: 'success',
  ignored: 'default'
}

const statusNames = {
  pending: '待处理',
  processed: '已处理',
  ignored: '已忽略'
}

const competitionColors = {
  low: 'green',
  medium: 'orange',
  high: 'red'
}

const competitionNames = {
  low: '低',
  medium: '中',
  high: '高'
}

const categoryNames = {
  tech: '科技',
  finance: '金融',
  health: '健康',
  education: '教育',
  entertainment: '娱乐',
  sports: '体育',
  travel: '旅游',
  food: '美食',
  fashion: '时尚',
  other: '其他'
}

const trendIcons = {
  up: <ArrowUpOutlined style={{ color: '#52c41a' }} />,
  down: <ArrowDownOutlined style={{ color: '#ff4d4f' }} />,
  stable: <MinusOutlined style={{ color: '#8c8c8c' }} />
}

function KeywordDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [editModal, setEditModal] = useState({ visible: false, field: '', value: '' })
  const [relatedKeywords, setRelatedKeywords] = useState([])

  useEffect(() => {
    loadKeywordDetail()
    loadHistory()
  }, [id])

  const loadKeywordDetail = async () => {
    try {
      setLoading(true)
      const result = await keywordApi.getById(id)
      if (result.success) {
        setKeyword(result.data)
        // 解析相关关键词
        if (result.data.related_keywords && typeof result.data.related_keywords === 'string') {
          setRelatedKeywords(result.data.related_keywords.split(',').map(k => k.trim()).filter(Boolean))
        } else if (Array.isArray(result.data.related_keywords)) {
          setRelatedKeywords(result.data.related_keywords)
        }
      }
    } catch (error) {
      message.error('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const loadHistory = async () => {
    try {
      setHistoryLoading(true)
      const result = await keywordApi.getHistory(id)
      if (result.success) {
        setHistory(result.data || [])
      }
    } catch (error) {
      console.error('加载历史失败:', error)
    } finally {
      setHistoryLoading(false)
    }
  }

  const handleSyncToFeishu = async () => {
    try {
      message.loading({ content: '正在同步...', key: 'sync' })
      const result = await keywordApi.syncToFeishu(id)
      if (result.success) {
        message.success({ content: '同步成功', key: 'sync' })
      }
    } catch (error) {
      message.error({ content: '同步失败: ' + error.message, key: 'sync' })
    }
  }

  const handleStatusChange = async (status) => {
    try {
      const result = await keywordApi.updateStatus(id, status)
      if (result.success) {
        message.success('状态更新成功')
        loadKeywordDetail()
      }
    } catch (error) {
      message.error('更新失败: ' + error.message)
    }
  }

  const handleEdit = (field, value) => {
    setEditModal({ visible: true, field, value })
  }

  const handleSaveEdit = async () => {
    try {
      const result = await keywordApi.updateInfo(id, { 
        [editModal.field]: editModal.value 
      })
      if (result.success) {
        message.success('更新成功')
        setEditModal({ visible: false, field: '', value: '' })
        loadKeywordDetail()
      }
    } catch (error) {
      message.error('更新失败: ' + error.message)
    }
  }

  // 历史趋势图表数据
  const getChartData = () => {
    return history.map(h => ({
      date: h.snapshot_date,
      value: h.search_volume
    })).reverse()
  }

  // 相关关键词表格列
  const relatedColumns = [
    {
      title: '相关关键词',
      dataIndex: 'keyword',
      key: 'keyword',
      render: (text) => <a>{text}</a>
    }
  ]

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <Spin size="large" />
      </div>
    )
  }

  if (!keyword) {
    return (
      <Card>
        <Empty description="关键词不存在" />
        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <Button onClick={() => navigate('/keywords')}>返回列表</Button>
        </div>
      </Card>
    )
  }

  return (
    <div>
      {/* 页面头部 */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/keywords')}>
            返回
          </Button>
          <h1 style={{ margin: 0 }}>关键词详情</h1>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button 
            icon={<CloudUploadOutlined />} 
            onClick={handleSyncToFeishu}
          >
            同步到飞书
          </Button>
          <Button 
            type="primary" 
            onClick={() => handleEdit('notes', keyword.notes || '')}
            icon={<EditOutlined />}
          >
            编辑
          </Button>
        </div>
      </div>

      {/* 基本信息卡片 */}
      <Card title="基本信息" style={{ marginBottom: 16 }}>
        <Row gutter={24}>
          <Col span={16}>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="关键词" span={2}>
                <strong style={{ fontSize: 18 }}>{keyword.keyword}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="来源平台">
                <Tag color={platformColors[keyword.source_platform]}>
                  {platformNames[keyword.source_platform] || keyword.source_platform}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={statusColors[keyword.status]}>
                  {statusNames[keyword.status] || keyword.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="搜索量">
                <span style={{ fontSize: 16, fontWeight: 'bold' }}>
                  {keyword.search_volume?.toLocaleString()}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="增长率">
                <span style={{ 
                  fontSize: 16, 
                  fontWeight: 'bold',
                  color: keyword.growth_rate > 50 ? '#52c41a' : keyword.growth_rate > 0 ? '#faad14' : '#ff4d4f' 
                }}>
                  {keyword.growth_rate > 0 ? '+' : ''}{keyword.growth_rate}%
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="趋势">
                {trendIcons[keyword.trend_direction]}
                <span style={{ marginLeft: 8 }}>
                  {keyword.trend_direction === 'up' ? '上升' : 
                   keyword.trend_direction === 'down' ? '下降' : '平稳'}
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="竞争程度">
                <Tag 
                  color={competitionColors[keyword.competition_level]}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleEdit('competition_level', keyword.competition_level)}
                >
                  {competitionNames[keyword.competition_level] || keyword.competition_level}
                  <EditOutlined style={{ marginLeft: 4, fontSize: 10 }} />
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="分类">
                <Tag 
                  color="blue"
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleEdit('category', keyword.category)}
                >
                  {categoryNames[keyword.category] || keyword.category}
                  <EditOutlined style={{ marginLeft: 4, fontSize: 10 }} />
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="发现时间">
                {dayjs(keyword.discovery_time).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="更新时间">
                {dayjs(keyword.last_updated).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>
                <div 
                  style={{ cursor: 'pointer', minHeight: 22 }}
                  onClick={() => handleEdit('notes', keyword.notes || '')}
                >
                  {keyword.notes || <span style={{ color: '#999' }}>点击添加备注...</span>}
                  <EditOutlined style={{ marginLeft: 8, fontSize: 12, color: '#999' }} />
                </div>
              </Descriptions.Item>
            </Descriptions>
          </Col>
          <Col span={8}>
            <Card size="small" title="快速操作">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Button 
                  block 
                  onClick={() => handleStatusChange('pending')}
                  type={keyword.status === 'pending' ? 'primary' : 'default'}
                >
                  标记为待处理
                </Button>
                <Button
                  block
                  onClick={() => handleStatusChange('processed')}
                  type={keyword.status === 'processed' ? 'primary' : 'default'}
                  style={keyword.status === 'processed' ? { background: '#52c41a', borderColor: '#52c41a', color: '#fff' } : {}}
                >
                  标记为已处理
                </Button>
                <Button 
                  block 
                  onClick={() => handleStatusChange('ignored')}
                  type={keyword.status === 'ignored' ? 'primary' : 'default'}
                >
                  标记为已忽略
                </Button>
              </div>
              <Divider />
              <Statistic 
                title="飞书同步状态" 
                value={keyword.feishu_record_id ? '已同步' : '未同步'}
                valueStyle={{ 
                  fontSize: 16,
                  color: keyword.feishu_record_id ? '#52c41a' : '#999' 
                }}
              />
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 历史趋势图表 */}
      <Card 
        title={
          <span>
            <HistoryOutlined style={{ marginRight: 8 }} />
            历史趋势
          </span>
        } 
        style={{ marginBottom: 16 }}
        loading={historyLoading}
      >
        {history.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={getChartData()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip
                formatter={(value) => [value?.toLocaleString(), '搜索量']}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#1890ff"
                strokeWidth={2}
                dot={{ fill: '#1890ff', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <Empty description="暂无历史数据" />
        )}
      </Card>

      {/* 相关关键词 */}
      {relatedKeywords.length > 0 && (
        <Card title="相关关键词">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {relatedKeywords.map((kw, index) => (
              <Tag key={index} style={{ padding: '4px 8px', cursor: 'pointer' }}>
                {kw}
              </Tag>
            ))}
          </div>
        </Card>
      )}

      {/* 编辑弹窗 */}
      <Modal
        title={
          editModal.field === 'category' ? '编辑分类' :
          editModal.field === 'competition_level' ? '编辑竞争程度' :
          editModal.field === 'notes' ? '编辑备注' : '编辑'
        }
        open={editModal.visible}
        onOk={handleSaveEdit}
        onCancel={() => setEditModal({ visible: false, field: '', value: '' })}
      >
        {editModal.field === 'category' && (
          <Select
            style={{ width: '100%' }}
            value={editModal.value}
            onChange={(val) => setEditModal(prev => ({ ...prev, value: val }))}
          >
            {Object.entries(categoryNames).map(([key, name]) => (
              <Option key={key} value={key}>{name}</Option>
            ))}
          </Select>
        )}
        {editModal.field === 'competition_level' && (
          <Select
            style={{ width: '100%' }}
            value={editModal.value}
            onChange={(val) => setEditModal(prev => ({ ...prev, value: val }))}
          >
            {Object.entries(competitionNames).map(([key, name]) => (
              <Option key={key} value={key}>{name}</Option>
            ))}
          </Select>
        )}
        {editModal.field === 'notes' && (
          <TextArea
            rows={4}
            value={editModal.value}
            onChange={(e) => setEditModal(prev => ({ ...prev, value: e.target.value }))}
            placeholder="请输入备注信息..."
          />
        )}
      </Modal>
    </div>
  )
}

export default KeywordDetail
