/**
 * 关键词API路由
 */

const express = require('express');
const router = express.Router();
const keywordService = require('../services/keyword-service');
const { PLATFORM_NAMES, KEYWORD_STATUS, STATUS_NAMES } = require('../config/constants');

/**
 * GET /api/keywords
 * 获取关键词列表
 */
router.get('/', (req, res) => {
  try {
    const {
      page, pageSize, status, platform, category, competition,
      minVolume, maxVolume, minGrowth, maxGrowth, search
    } = req.query;
    
    const options = {};
    if (page) options.page = parseInt(page);
    if (pageSize) options.pageSize = parseInt(pageSize);
    if (status) options.status = status;
    if (platform) options.platform = platform;
    if (category) options.category = category;
    if (competition) options.competition = competition;
    if (minVolume) options.minVolume = parseInt(minVolume);
    if (maxVolume) options.maxVolume = parseInt(maxVolume);
    if (minGrowth) options.minGrowth = parseFloat(minGrowth);
    if (maxGrowth) options.maxGrowth = parseFloat(maxGrowth);
    if (search) options.search = search;

    const result = keywordService.getKeywords(options);
    
    res.json({
      success: true,
      data: result.keywords,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/keywords/stats
 * 获取统计数据
 */
router.get('/stats', (req, res) => {
  try {
    const stats = keywordService.getStats();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/keywords/search
 * 搜索关键词
 */
router.get('/search', (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        error: '请提供搜索关键词'
      });
    }

    const results = keywordService.searchKeywords(q);
    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/keywords/export
 * 导出关键词
 */
router.get('/export', (req, res) => {
  try {
    const csv = keywordService.exportKeywords();
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=keywords.csv');
    res.send('\ufeff' + csv); // 添加BOM以支持中文
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/keywords/:id
 * 获取单个关键词详情
 */
router.get('/:id', (req, res) => {
  try {
    const keyword = keywordService.getKeywordById(req.params.id);
    
    if (!keyword) {
      return res.status(404).json({
        success: false,
        error: '关键词不存在'
      });
    }

    res.json({
      success: true,
      data: keyword
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/keywords/:id
 * 更新关键词信息（分类、备注、竞争程度等）
 */
router.put('/:id', (req, res) => {
  try {
    const { category, notes, competition_level, related_keywords } = req.body;
    
    const updateData = {};
    if (category !== undefined) updateData.category = category;
    if (notes !== undefined) updateData.notes = notes;
    if (competition_level !== undefined) updateData.competition_level = competition_level;
    if (related_keywords !== undefined) updateData.related_keywords = related_keywords;

    const result = keywordService.updateKeywordInfo(req.params.id, updateData);
    
    if (!result) {
      return res.status(404).json({
        success: false,
        error: '关键词不存在'
      });
    }

    res.json({
      success: true,
      message: '更新成功',
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/keywords/:id/status
 * 更新关键词状态
 */
router.put('/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    
    if (!Object.values(KEYWORD_STATUS).includes(status)) {
      return res.status(400).json({
        success: false,
        error: '无效的状态值'
      });
    }

    const result = keywordService.updateKeywordStatus(req.params.id, status);
    
    res.json({
      success: true,
      message: '状态更新成功'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * DELETE /api/keywords/:id
 * 删除关键词
 */
router.delete('/:id', (req, res) => {
  try {
    keywordService.deleteKeyword(req.params.id);
    
    res.json({
      success: true,
      message: '关键词已删除'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/keywords/sync
 * 同步到飞书
 */
router.post('/sync', async (req, res) => {
  try {
    const { id } = req.body;
    const result = await keywordService.syncToFeishu(id);
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/keywords/fetch
 * 手动获取关键词
 */
router.post('/fetch', async (req, res) => {
  try {
    const { platform } = req.body;
    
    let result;
    if (platform) {
      result = await keywordService.fetchKeywordsFromPlatform(platform);
    } else {
      result = await keywordService.fetchKeywordsFromAllPlatforms();
    }
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/keywords/:id/history
 * 获取关键词历史趋势
 */
router.get('/:id/history', (req, res) => {
  try {
    const keyword = keywordService.getKeywordById(req.params.id);
    
    if (!keyword) {
      return res.status(404).json({
        success: false,
        error: '关键词不存在'
      });
    }

    const history = keywordService.getKeywordHistory(
      keyword.keyword,
      keyword.source_platform
    );
    
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/keywords/batch/status
 * 批量更新关键词状态
 */
router.put('/batch/status', (req, res) => {
  try {
    const { ids, status } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供有效的关键词ID列表'
      });
    }

    if (!Object.values(KEYWORD_STATUS).includes(status)) {
      return res.status(400).json({
        success: false,
        error: '无效的状态值'
      });
    }

    const count = keywordService.batchUpdateStatus(ids, status);
    
    res.json({
      success: true,
      message: `成功更新 ${count} 条记录`,
      data: { count }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/keywords/batch
 * 批量更新关键词信息
 */
router.put('/batch', (req, res) => {
  try {
    const { ids, data } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供有效的关键词ID列表'
      });
    }

    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供要更新的数据'
      });
    }

    const count = keywordService.batchUpdateInfo(ids, data);
    
    res.json({
      success: true,
      message: `成功更新 ${count} 条记录`,
      data: { count }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/keywords/batch/delete
 * 批量删除关键词
 */
router.post('/batch/delete', (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供有效的关键词ID列表'
      });
    }

    const count = keywordService.batchDelete(ids);
    
    res.json({
      success: true,
      message: `成功删除 ${count} 条记录`,
      data: { count }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/keywords/batch/sync
 * 批量同步到飞书
 */
router.post('/batch/sync', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: '请提供有效的关键词ID列表'
      });
    }

    const result = await keywordService.batchSyncToFeishu(ids);
    
    res.json({
      success: true,
      message: `成功同步 ${result.synced} 条记录`,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
