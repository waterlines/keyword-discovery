import { useState, useEffect, useCallback } from 'react'
import { 
  Table, Card, Button, Input, Select, Tag, Space, Modal, 
  Descriptions, message, Popconfirm, Dropdown, Pagination, Spin
} from 'antd'
import { 
  SearchOutlined, 
  ReloadOutlined, 
  ExportOutlined,
  DeleteOutlined,
  SyncOutlined,
  CloudUploadOutlined,
  MoreOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  MinusOutlined
} from '@ant-design/icons'
import { keywordApi } from '../services/api'
import dayjs from 'dayjs'

const { Search } = Input
const { Option } = Select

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

function Keywords() {
  const [loading, setLoading] = useState(false)
  const [keywords, setKeywords] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0 })
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [detailModal, setDetailModal] = useState({ visible: false, keyword: null })
  
  // 筛选条件
  const [filters, setFilters] = useState({
    status: undefined,
    platform: undefined,
    search: ''
  })

  useEffect(() => {
    loadKeywords()
  }, [pagination.page, pagination.pageSize])

  const loadKeywords = async () => {
    try {
      setLoading(true)
      const params = {
        page: pagination.page,
        pageSize: pagination.pageSize,
        ...filters
      }
      
      const result = await keywordApi.getList(params)
      
      if (result.success) {
        setKeywords(result.data)
        setPagination(prev => ({ ...prev, total: result.pagination.total }))
      }
    } catch (error) {
      message.error('加载失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (value) => {
    setFilters(prev => ({ ...prev, search: value }))
    setPagination(prev => ({ ...prev, page: 1 }))
    setTimeout(loadKeywords, 0)
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPagination(prev => ({ ...prev, page: 1 }))
    setTimeout(loadKeywords, 0)
  }

  const handleStatusChange = async (id, status) => {
    try {
      const result = await keywordApi.updateStatus(id, status)
      if (result.success) {
        message.success('状态更新成功')
        loadKeywords()
      }
    } catch (error) {
      message.error('更新失败: ' + error.message)
    }
  }

  const handleDelete = async (id) => {
    try {
      const result = await keywordApi.delete(id)
      if (result.success) {
        message.success('删除成功')
        loadKeywords()
      }
    } catch (error) {
      message.error('删除失败: ' + error.message)
    }
  }

  const handleSyncToFeishu = async (id) => {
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

  const handleExport = async () => {
    try {
      message.loading({ content: '正在导出...', key: 'export' })
      const blob = await keywordApi.export()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `keywords_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
      message.success({ content: '导出成功', key: 'export' })
    } catch (error) {
      message.error({ content: '导出失败: ' + error.message, key: 'export' })
    }
  }

  const showDetail = (record) => {
    setDetailModal({ visible: true, keyword: record })
  }

  const columns = [
    {
      title: '关键词',
      dataIndex: 'keyword',
      key: 'keyword',
      width: 200,
      ellipsis: true,
      render: (text, record) => (
        <a onClick={() => showDetail(record)}>{text}</a>
      )
    },
    {
      title: '搜索量',
      dataIndex: 'search_volume',
      key: 'search_volume',
      width: 100,
      sorter: (a, b) => a.search_volume - b.search_volume,
      render: (val) => val?.toLocaleString()
    },
    {
      title: '增长率',
      dataIndex: 'growth_rate',
      key: 'growth_rate',
      width: 100,
      sorter: (a, b) => a.growth_rate - b.growth_rate,
      render: (val) => (
        <span style={{ color: val > 50 ? '#52c41a' : val > 0 ? '#faad14' : '#ff4d4f' }}>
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
      title: '来源平台',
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
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: 80,
      render: (val) => {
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
        return categoryNames[val] || val
      }
    },
    {
      title: '竞争程度',
      dataIndex: 'competition_level',
      key: 'competition_level',
      width: 100,
      render: (val) => (
        <Tag color={competitionColors[val] || 'default'}>
          {competitionNames[val] || val}
        </Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (val) => (
        <Tag color={statusColors[val] || 'default'}>
          {statusNames[val] || val}
        </Tag>
      )
    },
    {
      title: '发现时间',
      dataIndex: 'discovery_time',
      key: 'discovery_time',
      width: 160,
      sorter: (a, b) => new Date(a.discovery_time) - new Date(b.discovery_time),
      render: (val) => dayjs(val).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Dropdown
          menu={{
            items: [
              {
                key: 'detail',
                label: '查看详情',
                onClick: () => showDetail(record)
              },
              {
                key: 'sync',
                label: '同步到飞书',
                icon: <CloudUploadOutlined />,
                onClick: () => handleSyncToFeishu(record.id)
              },
              { type: 'divider' },
              {
                key: 'pending',
                label: '标记为待处理',
                onClick: () => handleStatusChange(record.id, 'pending')
              },
              {
                key: 'processed',
                label: '标记为已处理',
                onClick: () => handleStatusChange(record.id, 'processed')
              },
              {
                key: 'ignored',
                label: '标记为已忽略',
                onClick: () => handleStatusChange(record.id, 'ignored')
              },
              { type: 'divider' },
              {
                key: 'delete',
                label: '删除',
                icon: <DeleteOutlined />,
                danger: true,
                onClick: () => {
                  Modal.confirm({
                    title: '确认删除',
                    content: `确定要删除关键词 "${record.keyword}" 吗？`,
                    onOk: () => handleDelete(record.id)
                  })
                }
              }
            ]
          }}
        >
          <Button type="text" icon={<MoreOutlined />} />
        </Dropdown>
      )
    }
  ]

  const rowSelection = {
    selectedRowKeys,
    onChange: setSelectedRowKeys
  }

  return (
    <div>
      <div className="page-header">
        <h1>关键词列表</h1>
      </div>

      <Card>
        {/* 工具栏 */}
        <div className="table-actions">
          <div className="left">
            <Search
              placeholder="搜索关键词"
              allowClear
              onSearch={handleSearch}
              style={{ width: 250 }}
              enterButton={<SearchOutlined />}
            />
            <Select
              placeholder="选择状态"
              allowClear
              style={{ width: 120 }}
              value={filters.status}
              onChange={(val) => handleFilterChange('status', val)}
            >
              <Option value="pending">待处理</Option>
              <Option value="processed">已处理</Option>
              <Option value="ignored">已忽略</Option>
            </Select>
            <Select
              placeholder="选择平台"
              allowClear
              style={{ width: 150 }}
              value={filters.platform}
              onChange={(val) => handleFilterChange('platform', val)}
            >
              {Object.entries(platformNames).map(([key, name]) => (
                <Option key={key} value={key}>{name}</Option>
              ))}
            </Select>
          </div>
          <div className="right">
            <Button icon={<ReloadOutlined />} onClick={loadKeywords}>
              刷新
            </Button>
            <Button icon={<ExportOutlined />} onClick={handleExport}>
              导出
            </Button>
          </div>
        </div>

        {/* 表格 */}
        <Table
          columns={columns}
          dataSource={keywords}
          rowKey="id"
          loading={loading}
          rowSelection={rowSelection}
          scroll={{ x: 1300 }}
          pagination={{
            current: pagination.page,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => {
              setPagination(prev => ({ ...prev, page, pageSize }))
            }
          }}
        />
      </Card>

      {/* 详情弹窗 */}
      <Modal
        title="关键词详情"
        open={detailModal.visible}
        onCancel={() => setDetailModal({ visible: false, keyword: null })}
        footer={[
          <Button key="close" onClick={() => setDetailModal({ visible: false, keyword: null })}>
            关闭
          </Button>
        ]}
        width={600}
      >
        {detailModal.keyword && (
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="关键词" span={2}>
              <strong>{detailModal.keyword.keyword}</strong>
            </Descriptions.Item>
            <Descriptions.Item label="搜索量">
              {detailModal.keyword.search_volume?.toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="增长率">
              <span style={{ color: detailModal.keyword.growth_rate > 50 ? '#52c41a' : '#8c8c8c' }}>
                {detailModal.keyword.growth_rate > 0 ? '+' : ''}{detailModal.keyword.growth_rate}%
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="来源平台">
              <Tag color={platformColors[detailModal.keyword.source_platform]}>
                {platformNames[detailModal.keyword.source_platform]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="趋势">
              {trendIcons[detailModal.keyword.trend_direction]}
              <span style={{ marginLeft: 8 }}>
                {detailModal.keyword.trend_direction === 'up' ? '上升' : 
                 detailModal.keyword.trend_direction === 'down' ? '下降' : '平稳'}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label="分类">
              {detailModal.keyword.category}
            </Descriptions.Item>
            <Descriptions.Item label="竞争程度">
              <Tag color={competitionColors[detailModal.keyword.competition_level]}>
                {competitionNames[detailModal.keyword.competition_level]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={statusColors[detailModal.keyword.status]}>
                {statusNames[detailModal.keyword.status]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="发现时间">
              {dayjs(detailModal.keyword.discovery_time).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            <Descriptions.Item label="更新时间">
              {dayjs(detailModal.keyword.last_updated).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            <Descriptions.Item label="相关关键词" span={2}>
              {detailModal.keyword.related_keywords || '无'}
            </Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>
              {detailModal.keyword.notes || '无'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  )
}

export default Keywords
