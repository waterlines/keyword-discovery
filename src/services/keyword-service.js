/**
 * 关键词服务模块
 */

const { KeywordModel, TaskModel, SnapshotModel } = require('../models/database');
const { getEnabledAdapters } = require('../adapters');
const feishuService = require('./feishu-service');
const logger = require('../utils/logger');
const { config } = require('../config');
const { matchesFilter, uniqueBy, formatDate, calculateGrowthRate } = require('../utils/helpers');
const { TASK_STATUS } = require('../config/constants');

class KeywordService {
  constructor() {
    this.filter = config.filter;
  }

  /**
   * 设置筛选条件
   * @param {Object} newFilter - 新的筛选条件
   */
  setFilter(newFilter) {
    this.filter = { ...this.filter, ...newFilter };
  }

  /**
   * 从所有启用的平台获取关键词
   * @returns {Promise<Object>}
   */
  async fetchKeywordsFromAllPlatforms() {
    const taskId = TaskModel.create({ type: 'fetch_all' });
    TaskModel.start(taskId);
    
    const results = {
      total: 0,
      filtered: 0,
      saved: 0,
      synced: 0,
      byPlatform: {},
      errors: []
    };

    try {
      const enabledAdapters = getEnabledAdapters();
      logger.info(`开始从 ${enabledAdapters.length} 个平台获取关键词`);

      // 并行获取所有平台的关键词
      const fetchPromises = enabledAdapters.map(async ({ platform, adapter }) => {
        try {
          const keywords = await adapter.fetchWithRetry();
          return { platform, keywords, error: null };
        } catch (error) {
          return { platform, keywords: [], error: error.message };
        }
      });

      const fetchResults = await Promise.all(fetchPromises);

      // 处理每个平台的结果
      for (const { platform, keywords, error } of fetchResults) {
        if (error) {
          results.errors.push({ platform, error });
          continue;
        }

        results.byPlatform[platform] = keywords.length;
        results.total += keywords.length;

        // 应用筛选条件
        const filteredKeywords = keywords.filter(kw => matchesFilter(kw, this.filter));
        results.filtered += filteredKeywords.length;

        // 保存到数据库
        if (filteredKeywords.length > 0) {
          KeywordModel.batchUpsert(filteredKeywords.map(kw => ({
            ...kw,
            discoveryTime: formatDate(new Date())
          })));
          results.saved += filteredKeywords.length;

          // 保存快照用于计算增长率
          for (const kw of filteredKeywords) {
            SnapshotModel.save(platform, kw.keyword, kw.searchVolume);
          }
        }
      }

      // 同步到飞书
      if (feishuService.isConfigured()) {
        try {
          const pendingKeywords = KeywordModel.findPendingSync();
          if (pendingKeywords.length > 0) {
            const syncResults = await feishuService.batchCreateRecords(pendingKeywords);
            if (syncResults) {
              // 更新飞书记录ID
              for (let i = 0; i < pendingKeywords.length && i < syncResults.length; i++) {
                KeywordModel.updateFeishuRecordId(
                  pendingKeywords[i].id,
                  syncResults[i].record_id
                );
              }
              results.synced = syncResults.length;
            }
          }
        } catch (syncError) {
          logger.error(`同步到飞书失败: ${syncError.message}`);
          results.errors.push({ platform: 'feishu', error: syncError.message });
        }
      }

      TaskModel.complete(taskId, results);
      logger.info(`关键词获取完成: 总计 ${results.total}, 筛选后 ${results.filtered}, 保存 ${results.saved}, 同步 ${results.synced}`);
      
      return results;
    } catch (error) {
      TaskModel.fail(taskId, error.message);
      throw error;
    }
  }

  /**
   * 从指定平台获取关键词
   * @param {string} platform - 平台名称
   * @returns {Promise<Object>}
   */
  async fetchKeywordsFromPlatform(platform) {
    const { getAdapter } = require('../adapters');
    const adapter = getAdapter(platform);
    
    if (!adapter) {
      throw new Error(`未找到平台 "${platform}" 的适配器`);
    }

    if (!adapter.isEnabled()) {
      throw new Error(`平台 "${platform}" 的适配器已禁用`);
    }

    const taskId = TaskModel.create({ type: `fetch_${platform}` });
    TaskModel.start(taskId);

    try {
      const keywords = await adapter.fetchWithRetry();
      const filteredKeywords = keywords.filter(kw => matchesFilter(kw, this.filter));

      // 保存到数据库
      if (filteredKeywords.length > 0) {
        KeywordModel.batchUpsert(filteredKeywords.map(kw => ({
          ...kw,
          discoveryTime: formatDate(new Date())
        })));

        // 保存快照
        for (const kw of filteredKeywords) {
          SnapshotModel.save(platform, kw.keyword, kw.searchVolume);
        }
      }

      const results = {
        platform,
        total: keywords.length,
        filtered: filteredKeywords.length,
        saved: filteredKeywords.length
      };

      TaskModel.complete(taskId, results);
      return results;
    } catch (error) {
      TaskModel.fail(taskId, error.message);
      throw error;
    }
  }

  /**
   * 获取关键词列表
   * @param {Object} options - 查询选项
   * @returns {Object}
   */
  getKeywords(options = {}) {
    const { page = 1, pageSize = 20, ...filterOptions } = options;
    const offset = (page - 1) * pageSize;

    const keywords = KeywordModel.findAll({
      ...filterOptions,
      limit: pageSize,
      offset
    });

    const total = KeywordModel.count(filterOptions);

    return {
      keywords,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    };
  }

  /**
   * 获取单个关键词详情
   * @param {string} id - 关键词ID
   * @returns {Object|null}
   */
  getKeywordById(id) {
    return KeywordModel.findById(id);
  }

  /**
   * 更新关键词信息
   * @param {string} id - 关键词ID
   * @param {Object} data - 更新数据
   * @returns {Object|null}
   */
  updateKeywordInfo(id, data) {
    return KeywordModel.updateInfo(id, data);
  }

  /**
   * 更新关键词状态
   * @param {string} id - 关键词ID
   * @param {string} status - 新状态
   * @returns {boolean}
   */
  updateKeywordStatus(id, status) {
    return KeywordModel.updateStatus(id, status);
  }

  /**
   * 批量更新关键词状态
   * @param {Array} ids - 关键词ID数组
   * @param {string} status - 新状态
   * @returns {number} 更新的数量
   */
  batchUpdateStatus(ids, status) {
    let count = 0;
    for (const id of ids) {
      const result = KeywordModel.updateStatus(id, status);
      if (result.success !== false) count++;
    }
    return count;
  }

  /**
   * 批量更新关键词信息
   * @param {Array} ids - 关键词ID数组
   * @param {Object} data - 更新数据
   * @returns {number} 更新的数量
   */
  batchUpdateInfo(ids, data) {
    return KeywordModel.batchUpdateInfo(ids, data);
  }

  /**
   * 批量删除关键词
   * @param {Array} ids - 关键词ID数组
   * @returns {number} 删除的数量
   */
  batchDelete(ids) {
    return KeywordModel.batchDelete(ids);
  }

  /**
   * 批量同步到飞书
   * @param {Array} ids - 关键词ID数组
   * @returns {Promise<Object>}
   */
  async batchSyncToFeishu(ids) {
    if (!feishuService.isConfigured()) {
      throw new Error('飞书配置不完整');
    }

    const keywordsToSync = [];
    for (const id of ids) {
      const keyword = KeywordModel.findById(id);
      if (keyword && !keyword.feishu_record_id) {
        keywordsToSync.push(keyword);
      }
    }

    if (keywordsToSync.length === 0) {
      return { synced: 0, total: ids.length, message: '没有需要同步的关键词' };
    }

    const results = await feishuService.batchCreateRecords(keywordsToSync);
    
    if (results) {
      for (let i = 0; i < keywordsToSync.length && i < results.length; i++) {
        KeywordModel.updateFeishuRecordId(
          keywordsToSync[i].id,
          results[i].record_id
        );
      }
    }

    return {
      synced: results ? results.length : 0,
      total: ids.length
    };
  }

  /**
   * 删除关键词
   * @param {string} id - 关键词ID
   * @returns {boolean}
   */
  deleteKeyword(id) {
    return KeywordModel.delete(id);
  }

  /**
   * 获取统计数据
   * @returns {Object}
   */
  getStats() {
    return KeywordModel.getStats();
  }

  /**
   * 手动同步到飞书
   * @param {string} id - 关键词ID（可选，不传则同步所有待同步的）
   * @returns {Promise<Object>}
   */
  async syncToFeishu(id = null) {
    if (!feishuService.isConfigured()) {
      throw new Error('飞书配置不完整');
    }

    let keywordsToSync = [];
    
    if (id) {
      const keyword = KeywordModel.findById(id);
      if (keyword) {
        keywordsToSync = [keyword];
      }
    } else {
      keywordsToSync = KeywordModel.findPendingSync();
    }

    if (keywordsToSync.length === 0) {
      return { synced: 0, message: '没有需要同步的关键词' };
    }

    const results = await feishuService.batchCreateRecords(keywordsToSync);
    
    if (results) {
      for (let i = 0; i < keywordsToSync.length && i < results.length; i++) {
        KeywordModel.updateFeishuRecordId(
          keywordsToSync[i].id,
          results[i].record_id
        );
      }
    }

    return {
      synced: results ? results.length : 0,
      total: keywordsToSync.length
    };
  }

  /**
   * 获取任务列表
   * @param {number} limit - 限制数量
   * @returns {Array}
   */
  getTasks(limit = 10) {
    return TaskModel.findRecent(limit);
  }

  /**
   * 搜索关键词
   * @param {string} query - 搜索关键词
   * @param {Object} options - 搜索选项
   * @returns {Array}
   */
  searchKeywords(query, options = {}) {
    const allKeywords = KeywordModel.findAll(options);
    const lowerQuery = query.toLowerCase();
    
    return allKeywords.filter(kw => 
      kw.keyword.toLowerCase().includes(lowerQuery) ||
      (kw.related_keywords && kw.related_keywords.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * 获取关键词历史趋势
   * @param {string} keyword - 关键词
   * @param {string} platform - 平台
   * @returns {Array}
   */
  getKeywordHistory(keyword, platform) {
    return SnapshotModel.getHistory(platform, keyword, 30);
  }

  /**
   * 批量更新关键词分类
   * @param {Array} ids - 关键词ID数组
   * @param {string} category - 分类
   * @returns {number} 更新的数量
   */
  batchUpdateCategory(ids, category) {
    let count = 0;
    for (const id of ids) {
      const keyword = KeywordModel.findById(id);
      if (keyword) {
        KeywordModel.upsert({
          ...keyword,
          category
        });
        count++;
      }
    }
    return count;
  }

  /**
   * 导出关键词数据
   * @param {Object} options - 导出选项
   * @returns {string} CSV格式的数据
   */
  exportKeywords(options = {}) {
    const keywords = KeywordModel.findAll(options);
    
    const headers = ['关键词', '搜索量', '增长率', '来源平台', '分类', '趋势', '发现时间', '状态'];
    const rows = keywords.map(kw => [
      kw.keyword,
      kw.search_volume,
      kw.growth_rate,
      kw.source_platform,
      kw.category,
      kw.trend_direction,
      kw.discovery_time,
      kw.status
    ]);

    const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    return csv;
  }
}

module.exports = new KeywordService();
