import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  Table, Card, Button, Input, Select, Tag, Space, Modal, 
  Descriptions, message, Popconfirm, Dropdown, Pagination, Spin,
  InputNumber, Popover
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
  MinusOutlined,
  FilterOutlined,
  EditOutlined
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

function Keywords() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [keywords, setKeywords] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0 })
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [detailModal, setDetailModal] = useState({ visible: false, keyword: null })
  const [batchEditModal, setBatchEditModal] = useState({ visible: false, field: '', value: '' })
  
  // 筛选条件
  const [filters, setFilters] = useState({
    status: undefined,
    platform: undefined,
    category: undefined,
    competition: undefined,
    search: '',
    minVolume: undefined,
    maxVolume: undefined,
    minGrowth: undefined,
    maxGrowth: undefined
  })

  // 高级筛选显示状态
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false)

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
      
      // 移除空值参数
      Object.keys(params).forEach(key => {
        if (params[key] === undefined || params[key] === '' || params[key] === null) {
          delete params[key]
        }
      })
      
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

  const handleResetFilters = () => {
    setFilters({
      status: undefined,
      platform: undefined,
      category: undefined,
      competition: undefined,
      search: '',
      minVolume: undefined,
      maxVolume: undefined,
      minGrowth: undefined,
      maxGrowth: undefined
    })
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

  // 批量操作
  const handleBatchStatusChange = async (status) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择关键词')
      return
    }
    
    try {
      const result = await keywordApi.batchUpdateStatus(selectedRowKeys, status)
      if (result.success) {
        message.success(`成功更新 ${result.data.count} 条记录`)
        setSelectedRowKeys([])
        loadKeywords()
      }
    } catch (error) {
      message.error('批量更新失败: ' + error.message)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择关键词')
      return
    }
    
    Modal.confirm({
      title: '确认批量删除',
      content: `确定要删除选中的 ${selectedRowKeys.length} 个关键词吗？`,
      onOk: async () => {
        try {
          const result = await keywordApi.batchDelete(selectedRowKeys)
          if (result.success) {
            message.success(`成功删除 ${result.data.count} 条记录`)
            setSelectedRowKeys([])
            loadKeywords()
          }
        } catch (error) {
          message.error('批量删除失败: ' + error.message)
        }
      }
    })
  }

  const handleBatchSync = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择关键词')
      return
    }
    
    try {
      message.loading({ content: '正在批量同步...', key: 'batchSync' })
      const result = await keywordApi.batchSyncToFeishu(selectedRowKeys)
      if (result.success) {
        message.success({ content: `成功同步 ${result.data.synced} 条记录`, key: 'batchSync' })
        setSelectedRowKeys([])
        loadKeywords()
      }
    } catch (error) {
      message.error({ content: '批量同步失败: ' + error.message, key: 'batchSync' })
    }
  }

  const handleBatchEdit = (field) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择关键词')
      return
    }
    setBatchEditModal({ visible: true, field, value: '' })
  }

  const handleSaveBatchEdit = async () => {
    try {
      const result = await keywordApi.batchUpdateInfo(selectedRowKeys, { 
        [batchEditModal.field]: batchEditModal.value 
      })
      if (result.success) {
        message.success(`成功更新 ${result.data.count} 条记录`)
        setBatchEditModal({ visible: false, field: '', value: '' })
        setSelectedRowKeys([])
        loadKeywords()
      }
    } catch (error) {
      message.error('批量更新失败: ' + error.message)
    }
  }

  const showDetail = (record) => {
    // 跳转到详情页
    navigate(`/keywords/${record.id}`)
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
      render: (val) => (
        <Tag color="blue">
          {categoryNames[val] || val}
        </Tag>
      )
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

  // 批量操作菜单
  const batchMenuItems = [
    {
      key: 'batchProcessed',
      label: '批量标记为已处理',
      onClick: () => handleBatchStatusChange('processed')
    },
    {
      key: 'batchPending',
      label: '批量标记为待处理',
      onClick: () => handleBatchStatusChange('pending')
    },
    {
      key: 'batchIgnored',
      label: '批量标记为已忽略',
      onClick: () => handleBatchStatusChange('ignored')
    },
    { type: 'divider' },
    {
      key: 'batchCategory',
      label: '批量设置分类',
      onClick: () => handleBatchEdit('category')
    },
    {
      key: 'batchCompetition',
      label: '批量设置竞争程度',
      onClick: () => handleBatchEdit('competition_level')
    },
    { type: 'divider' },
    {
      key: 'batchSync',
      label: '批量同步到飞书',
      icon: <CloudUploadOutlined />,
      onClick: handleBatchSync
    },
    { type: 'divider' },
    {
      key: 'batchDelete',
      label: '批量删除',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: handleBatchDelete
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1>关键词列表</h1>
      </div>

      <Card>
        {/* 工具栏 */}
        <div className="table-actions">
          <div className="left" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Search
              placeholder="搜索关键词"
              allowClear
              onSearch={handleSearch}
              style={{ width: 250 }}
              enterButton={<SearchOutlined />}
              value={filters.search}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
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
            <Select
              placeholder="选择分类"
              allowClear
              style={{ width: 120 }}
              value={filters.category}
              onChange={(val) => handleFilterChange('category', val)}
            >
              {Object.entries(categoryNames).map(([key, name]) => (
                <Option key={key} value={key}>{name}</Option>
              ))}
            </Select>
            <Select
              placeholder="竞争程度"
              allowClear
              style={{ width: 120 }}
              value={filters.competition}
              onChange={(val) => handleFilterChange('competition', val)}
            >
              {Object.entries(competitionNames).map(([key, name]) => (
                <Option key={key} value={key}>{name}</Option>
              ))}
            </Select>
            <Popover
              content={
                <div style={{ width: 300 }}>
                  <div style={{ marginBottom: 8 }}>
                    <span style={{ width: 60, display: 'inline-block' }}>搜索量:</span>
                    <InputNumber 
                      placeholder="最小" 
                      style={{ width: 100 }} 
                      value={filters.minVolume}
                      onChange={(val) => setFilters(prev => ({ ...prev, minVolume: val }))}
                    />
                    <span style={{ margin: '0 8px' }}>-</span>
                    <InputNumber 
                      placeholder="最大" 
                      style={{ width: 100 }}
                      value={filters.maxVolume}
                      onChange={(val) => setFilters(prev => ({ ...prev, maxVolume: val }))}
                    />
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <span style={{ width: 60, display: 'inline-block' }}>增长率:</span>
                    <InputNumber 
                      placeholder="最小%" 
                      style={{ width: 100 }} 
                      value={filters.minGrowth}
                      onChange={(val) => setFilters(prev => ({ ...prev, minGrowth: val }))}
                    />
                    <span style={{ margin: '0 8px' }}>-</span>
                    <InputNumber 
                      placeholder="最大%" 
                      style={{ width: 100 }}
                      value={filters.maxGrowth}
                      onChange={(val) => setFilters(prev => ({ ...prev, maxGrowth: val }))}
                    />
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <Button size="small" onClick={handleResetFilters} style={{ marginRight: 8 }}>重置</Button>
                    <Button size="small" type="primary" onClick={loadKeywords}>应用</Button>
                  </div>
                </div>
              }
              title="高级筛选"
              trigger="click"
              open={showAdvancedFilter}
              onOpenChange={setShowAdvancedFilter}
            >
              <Button icon={<FilterOutlined />} type={showAdvancedFilter ? 'primary' : 'default'}>
                高级筛选
              </Button>
            </Popover>
          </div>
          <div className="right" style={{ display: 'flex', gap: 8 }}>
            {selectedRowKeys.length > 0 && (
              <Dropdown menu={{ items: batchMenuItems }}>
                <Button>
                  批量操作 ({selectedRowKeys.length})
                </Button>
              </Dropdown>
            )}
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
          scroll={{ x: 1400 }}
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

      {/* 详情弹窗（保留用于快速预览） */}
      <Modal
        title="关键词详情"
        open={detailModal.visible}
        onCancel={() => setDetailModal({ visible: false, keyword: null })}
        footer={[
          <Button key="detail" type="primary" onClick={() => {
            setDetailModal({ visible: false, keyword: null })
            navigate(`/keywords/${detailModal.keyword.id}`)
          }}>
            查看完整详情
          </Button>,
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
              {categoryNames[detailModal.keyword.category] || detailModal.keyword.category}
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

      {/* 批量编辑弹窗 */}
      <Modal
        title={
          batchEditModal.field === 'category' ? '批量设置分类' :
          batchEditModal.field === 'competition_level' ? '批量设置竞争程度' : '批量编辑'
        }
        open={batchEditModal.visible}
        onOk={handleSaveBatchEdit}
        onCancel={() => setBatchEditModal({ visible: false, field: '', value: '' })}
      >
        <p>将为选中的 {selectedRowKeys.length} 个关键词设置：</p>
        {batchEditModal.field === 'category' && (
          <Select
            style={{ width: '100%' }}
            value={batchEditModal.value}
            onChange={(val) => setBatchEditModal(prev => ({ ...prev, value: val }))}
            placeholder="请选择分类"
          >
            {Object.entries(categoryNames).map(([key, name]) => (
              <Option key={key} value={key}>{name}</Option>
            ))}
          </Select>
        )}
        {batchEditModal.field === 'competition_level' && (
          <Select
            style={{ width: '100%' }}
            value={batchEditModal.value}
            onChange={(val) => setBatchEditModal(prev => ({ ...prev, value: val }))}
            placeholder="请选择竞争程度"
          >
            {Object.entries(competitionNames).map(([key, name]) => (
              <Option key={key} value={key}>{name}</Option>
            ))}
          </Select>
        )}
      </Modal>
    </div>
  )
}

export default Keywords
