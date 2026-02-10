import { useState, useEffect } from 'react'
import { Card, Row, Col, Table, Tag, Button, Spin, message } from 'antd'
import { 
  SyncOutlined, 
  RiseOutlined, 
  FileTextOutlined,
  CheckCircleOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  MinusOutlined
} from '@ant-design/icons'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { keywordApi, taskApi } from '../services/api'
import dayjs from 'dayjs'

const trendIcons = {
  up: <ArrowUpOutlined style={{ color: '#52c41a' }} />,
  down: <ArrowDownOutlined style={{ color: '#ff4d4f' }} />,
  stable: <MinusOutlined style={{ color: '#8c8c8c' }} />
}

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

function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [recentKeywords, setRecentKeywords] = useState([])
  const [fetching, setFetching] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [statsRes, keywordsRes] = await Promise.all([
        keywordApi.getStats(),
        keywordApi.getList({ pageSize: 10 })
      ])
      
      if (statsRes.success) {
        setStats(statsRes.data)
      }
      
      if (keywordsRes.success) {
        setRecentKeywords(keywordsRes.data)
      }
    } catch (error) {
      message.error('加载数据失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleFetchKeywords = async () => {
    try {
      setFetching(true)
      message.loading({ content: '正在获取关键词...', key: 'fetch' })
      const result = await keywordApi.fetch()
      
      if (result.success) {
        message.success({ 
          content: `获取完成！总计: ${result.data.total}, 筛选后: ${result.data.filtered}, 保存: ${result.data.saved}`, 
          key: 'fetch',
          duration: 5
        })
        loadData()
      }
    } catch (error) {
      message.error({ content: '获取失败: ' + error.message, key: 'fetch' })
    } finally {
      setFetching(false)
    }
  }

  const columns = [
    {
      title: '关键词',
      dataIndex: 'keyword',
      key: 'keyword',
      width: 200,
      ellipsis: true
    },
    {
      title: '搜索量',
      dataIndex: 'search_volume',
      key: 'search_volume',
      width: 100,
      render: (val) => val?.toLocaleString()
    },
    {
      title: '增长率',
      dataIndex: 'growth_rate',
      key: 'growth_rate',
      width: 100,
      render: (val) => (
        <span style={{ color: val > 50 ? '#52c41a' : '#8c8c8c' }}>
          {val > 0 ? '+' : ''}{val}%
        </span>
      )
    },
    {
      title: '趋势',
      dataIndex: 'trend_direction',
      key: 'trend_direction',
      width: 80,
      render: (val) => trendIcons[val] || trendIcons.stable
    },
    {
      title: '来源',
      dataIndex: 'source_platform',
      key: 'source_platform',
      width: 120,
      render: (val) => (
        <Tag color={platformColors[val] || '#default'}>
          {platformNames[val] || val}
        </Tag>
      )
    },
    {
      title: '发现时间',
      dataIndex: 'discovery_time',
      key: 'discovery_time',
      width: 160,
      render: (val) => dayjs(val).format('MM-DD HH:mm')
    }
  ]

  if (loading) {
    return (
      <div className="loading-container">
        <Spin size="large" />
      </div>
    )
  }

  // 生成趋势图表数据（模拟最近7天）
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const date = dayjs().subtract(6 - i, 'day').format('MM-DD')
    const baseCount = stats?.total ? Math.floor(stats.total / 7) : 10
    return {
      date,
      count: baseCount + Math.floor(Math.random() * 20)
    }
  })

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>仪表盘</h1>
        <Button 
          type="primary" 
          icon={<SyncOutlined spin={fetching} />}
          onClick={handleFetchKeywords}
          loading={fetching}
        >
          立即获取关键词
        </Button>
      </div>

      {/* 统计卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card" bordered={false}>
            <div className="stat-value">{stats?.today || 0}</div>
            <div className="stat-label">今日发现</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card green" bordered={false}>
            <div className="stat-value">{stats?.pending || 0}</div>
            <div className="stat-label">待处理</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card orange" bordered={false}>
            <div className="stat-value">{stats?.processed || 0}</div>
            <div className="stat-label">已处理</div>
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card className="stat-card blue" bordered={false}>
            <div className="stat-value">{stats?.total || 0}</div>
            <div className="stat-label">总计</div>
          </Card>
        </Col>
      </Row>

      {/* 趋势图表 */}
      <Card title="最近7天发现趋势" style={{ marginBottom: 24 }}>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Line 
              type="monotone" 
              dataKey="count" 
              stroke="#1890ff" 
              strokeWidth={2}
              dot={{ fill: '#1890ff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* 平台分布 */}
      {stats?.byPlatform?.length > 0 && (
        <Card title="平台分布" style={{ marginBottom: 24 }}>
          <Row gutter={[16, 16]}>
            {stats.byPlatform.map(item => (
              <Col xs={12} sm={8} md={6} lg={4} key={item.source_platform}>
                <div style={{ textAlign: 'center' }}>
                  <Tag color={platformColors[item.source_platform] || '#default'} style={{ marginBottom: 8 }}>
                    {platformNames[item.source_platform] || item.source_platform}
                  </Tag>
                  <div style={{ fontSize: 24, fontWeight: 600 }}>{item.count}</div>
                </div>
              </Col>
            ))}
          </Row>
        </Card>
      )}

      {/* 最新发现的关键词 */}
      <Card title="最新发现的关键词">
        <Table
          columns={columns}
          dataSource={recentKeywords}
          rowKey="id"
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  )
}

export default Dashboard
