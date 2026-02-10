/**
 * SEMrush 适配器
 */

const axios = require('axios');
const BaseAdapter = require('./base');
const logger = require('../utils/logger');
const { getTrendDirection } = require('../utils/helpers');
const { config } = require('../config');
const { PLATFORMS } = require('../config/constants');

class SemrushAdapter extends BaseAdapter {
  constructor() {
    super(PLATFORMS.SEMRUSH);
    this.baseUrl = 'https://api.semrush.com';
    this.apiKey = config.apiKeys.semrush;
    
    // 如果没有API Key，禁用此适配器
    if (!this.apiKey) {
      this.enabled = false;
      logger.warn('SEMrush API Key 未配置，适配器已禁用');
    }
  }

  /**
   * 验证配置
   * @returns {boolean}
   */
  validateConfig() {
    return !!this.apiKey;
  }

  /**
   * 获取趋势关键词
   * @returns {Promise<Array>}
   */
  async fetchTrendingKeywords() {
    if (!this.apiKey) {
      logger.warn('SEMrush API Key 未配置');
      return [];
    }

    try {
      // 获取中国市场的热门关键词
      const keywords = await this.getTrendingKeywords('cn');
      return keywords;
    } catch (error) {
      logger.error(`SEMrush API 调用失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 获取指定数据库的趋势关键词
   * @param {string} database - 数据库代码（如 'cn', 'us'）
   * @returns {Promise<Array>}
   */
  async getTrendingKeywords(database = 'cn') {
    try {
      // 使用 SEMrush 的 Phrase This Report 获取关键词数据
      // 注意：这需要一个种子关键词，这里使用一些通用的热门词
      const seedKeywords = ['AI', '人工智能', 'ChatGPT', '新能源', '科技', '健康', '投资'];
      const allKeywords = [];

      for (const seed of seedKeywords) {
        try {
          const response = await axios.get(this.baseUrl, {
            params: {
              type: 'phrase_this',
              key: this.apiKey,
              phrase: seed,
              database: database,
              display_limit: 20,
              display_sort: 'nq_desc' // 按搜索量降序
            },
            timeout: 15000
          });

          const keywords = this.parseApiResponse(response.data, database);
          allKeywords.push(...keywords);
        } catch (err) {
          logger.warn(`SEMrush 种子关键词 "${seed}" 查询失败: ${err.message}`);
        }
      }

      // 去重
      const uniqueKeywords = this.deduplicateKeywords(allKeywords);
      return uniqueKeywords;
    } catch (error) {
      logger.error(`SEMrush 获取趋势关键词失败: ${error.message}`);
      return [];
    }
  }

  /**
   * 获取关键词详情
   * @param {string} keyword - 关键词
   * @param {string} database - 数据库
   * @returns {Promise<Object>}
   */
  async getKeywordInfo(keyword, database = 'cn') {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          type: 'phrase_this',
          key: this.apiKey,
          phrase: keyword,
          database: database,
          display_limit: 1
        },
        timeout: 10000
      });

      const lines = response.data.split('\n').filter(line => line.trim());
      if (lines.length > 1) {
        const data = lines[1].split(';');
        return {
          keyword: data[0],
          searchVolume: parseInt(data[1]) || 0,
          cpc: parseFloat(data[2]) || 0,
          competition: parseFloat(data[3]) || 0
        };
      }

      return null;
    } catch (error) {
      logger.error(`获取关键词 "${keyword}" 详情失败: ${error.message}`);
      return null;
    }
  }

  /**
   * 获取关键词历史数据
   * @param {string} keyword - 关键词
   * @param {string} database - 数据库
   * @returns {Promise<Object>}
   */
  async getKeywordHistory(keyword, database = 'cn') {
    try {
      const response = await axios.get(this.baseUrl, {
        params: {
          type: 'phrase_historical',
          key: this.apiKey,
          phrase: keyword,
          database: database
        },
        timeout: 10000
      });

      return this.parseHistoryResponse(response.data);
    } catch (error) {
      logger.error(`获取关键词历史数据失败: ${error.message}`);
      return null;
    }
  }

  /**
   * 解析API响应
   * @param {string} data - API响应数据
   * @param {string} database - 数据库
   * @returns {Array}
   */
  parseApiResponse(data, database) {
    const lines = data.split('\n').filter(line => line.trim());
    const keywords = [];

    // 跳过标题行
    for (let i = 1; i < lines.length; i++) {
      const columns = lines[i].split(';');
      
      if (columns.length >= 4) {
        const searchVolume = parseInt(columns[1]) || 0;
        const competition = parseFloat(columns[3]) || 0;

        keywords.push({
          keyword: columns[0],
          searchVolume,
          growthRate: this.estimateGrowthRate(searchVolume, competition),
          trendDirection: getTrendDirection(this.estimateGrowthRate(searchVolume, competition)),
          relatedKeywords: [],
          category: 'other',
          competitionLevel: this.mapCompetitionLevel(competition)
        });
      }
    }

    return keywords;
  }

  /**
   * 解析历史数据响应
   * @param {string} data - API响应数据
   * @returns {Object}
   */
  parseHistoryResponse(data) {
    const lines = data.split('\n').filter(line => line.trim());
    const history = [];

    for (let i = 1; i < lines.length; i++) {
      const columns = lines[i].split(';');
      if (columns.length >= 2) {
        history.push({
          date: columns[0],
          searchVolume: parseInt(columns[1]) || 0
        });
      }
    }

    // 计算增长率
    if (history.length >= 2) {
      const recent = history[history.length - 1].searchVolume;
      const previous = history[0].searchVolume;
      const growthRate = previous > 0 ? Math.round(((recent - previous) / previous) * 100) : 0;

      return {
        history,
        growthRate,
        trendDirection: getTrendDirection(growthRate)
      };
    }

    return { history, growthRate: 0, trendDirection: 'stable' };
  }

  /**
   * 估算增长率
   * @param {number} searchVolume - 搜索量
   * @param {number} competition - 竞争度
   * @returns {number}
   */
  estimateGrowthRate(searchVolume, competition) {
    // 基于搜索量和竞争度估算增长率
    // 高搜索量 + 低竞争 = 高增长潜力
    if (searchVolume > 10000 && competition < 0.3) return 100;
    if (searchVolume > 5000 && competition < 0.5) return 75;
    if (searchVolume > 1000) return 50;
    return 30;
  }

  /**
   * 映射竞争程度
   * @param {number} competition - SEMrush竞争度 (0-1)
   * @returns {string}
   */
  mapCompetitionLevel(competition) {
    if (competition > 0.7) return 'high';
    if (competition > 0.3) return 'medium';
    return 'low';
  }

  /**
   * 关键词去重
   * @param {Array} keywords - 关键词数组
   * @returns {Array}
   */
  deduplicateKeywords(keywords) {
    const seen = new Set();
    return keywords.filter(k => {
      if (seen.has(k.keyword)) return false;
      seen.add(k.keyword);
      return true;
    });
  }
}

module.exports = SemrushAdapter;
