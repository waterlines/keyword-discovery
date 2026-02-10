/**
 * 设置API路由
 */

const express = require('express');
const router = express.Router();
const { config } = require('../config');
const { getAdaptersStatus, setAdapterEnabled } = require('../adapters');
const feishuService = require('../services/feishu-service');
const keywordService = require('../services/keyword-service');
const { PLATFORMS, PLATFORM_NAMES } = require('../config/constants');

/**
 * GET /api/settings
 * 获取所有设置
 */
router.get('/', (req, res) => {
  try {
    const settings = {
      filter: config.filter,
      scheduler: {
        cron: config.scheduler.cron
      },
      adapters: getAdaptersStatus(),
      feishu: {
        configured: feishuService.isConfigured(),
        appId: config.feishu.appId ? `${config.feishu.appId.slice(0, 4)}****` : null
      }
    };
    
    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/settings/filter
 * 更新筛选条件
 */
router.put('/filter', (req, res) => {
  try {
    const { minSearchVolume, maxSearchVolume, minGrowthRate } = req.body;
    
    const newFilter = {};
    if (minSearchVolume !== undefined) newFilter.minSearchVolume = parseInt(minSearchVolume);
    if (maxSearchVolume !== undefined) newFilter.maxSearchVolume = parseInt(maxSearchVolume);
    if (minGrowthRate !== undefined) newFilter.minGrowthRate = parseInt(minGrowthRate);
    
    keywordService.setFilter(newFilter);
    
    res.json({
      success: true,
      message: '筛选条件已更新',
      data: keywordService.filter
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/settings/adapter/:platform
 * 启用/禁用适配器
 */
router.put('/adapter/:platform', (req, res) => {
  try {
    const { platform } = req.params;
    const { enabled } = req.body;
    
    if (!Object.values(PLATFORMS).includes(platform)) {
      return res.status(400).json({
        success: false,
        error: '无效的平台名称'
      });
    }
    
    setAdapterEnabled(platform, enabled);
    
    res.json({
      success: true,
      message: `适配器 ${PLATFORM_NAMES[platform]} 已${enabled ? '启用' : '禁用'}`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/settings/platforms
 * 获取所有平台列表
 */
router.get('/platforms', (req, res) => {
  try {
    const platforms = Object.values(PLATFORMS).map(platform => ({
      id: platform,
      name: PLATFORM_NAMES[platform]
    }));
    
    res.json({
      success: true,
      data: platforms
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/settings/feishu/test
 * 测试飞书连接
 */
router.post('/feishu/test', async (req, res) => {
  try {
    if (!feishuService.isConfigured()) {
      return res.status(400).json({
        success: false,
        error: '飞书配置不完整'
      });
    }
    
    const token = await feishuService.getAccessToken();
    
    res.json({
      success: true,
      message: '飞书连接成功'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `飞书连接失败: ${error.message}`
    });
  }
});

/**
 * POST /api/settings/feishu/create-table
 * 创建飞书多维表格
 */
router.post('/feishu/create-table', async (req, res) => {
  try {
    const { tableName } = req.body;
    const result = await feishuService.createTable(tableName || '新词发现');
    
    res.json({
      success: true,
      message: '飞书多维表格创建成功',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: `创建飞书表格失败: ${error.message}`
    });
  }
});

module.exports = router;
