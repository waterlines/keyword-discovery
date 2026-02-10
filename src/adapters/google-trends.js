/**
 * Google Trends 适配器
 */

const googleTrends = require('google-trends-api');
const BaseAdapter = require('./base');
const logger = require('../utils/logger');
const { getTrendDirection } = require('../utils/helpers');
const { PLATFORMS } = require('../config/constants');

class GoogleTrendsAdapter extends BaseAdapter {
  constructor() {
    super(PLATFORMS.GOOGLE_TRENDS);
  }

  /**
   * 获取每日趋势关键词
   * @returns {Promise<Array>}
   */
  async fetchTrendingKeywords() {
    try {
      const results = await googleTrends.dailyTrends({
        geo: 'CN',
        category: 'all',
        hl: 'zh-CN'
      });

      const parsedResults = JSON.parse(results);
      const trends = [];

      // 解析每日趋势
      if (parsedResults.default && parsedResults.default.trendingSearchesDays) {
        for (const day of parsedResults.default.trendingSearchesDays) {
          for (const trend of day.trendingSearches) {
            const keyword = trend.title.query;
            
            // 估算搜索量（Google Trends不提供绝对值，使用流量比例估算）
            const traffic = trend.formattedTraffic || '';
            const searchVolume = this.estimateSearchVolume(traffic);
            
            trends.push({
              keyword,
              searchVolume,
              growthRate: this.estimateGrowthRate(traffic),
              trendDirection: getTrendDirection(this.estimateGrowthRate(traffic)),
              relatedKeywords: trend.relatedQueries ? trend.relatedQueries.map(q => q.query) : [],
              category: 'other'
            });
          }
        }
      }

      return trends;
    } catch (error) {
      logger.error(`Google Trends API 调用失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 获取关键词的兴趣随时间变化
   * @param {string} keyword - 关键词
   * @returns {Promise<Object>}
   */
  async getInterestOverTime(keyword) {
    try {
      const results = await googleTrends.interestOverTime({
        keyword,
        geo: 'CN',
        hl: 'zh-CN',
        timeRange: 'today 3-m'
      });

      const parsedResults = JSON.parse(results);
      
      if (parsedResults.default && parsedResults.default.timelineData) {
        const timeline = parsedResults.default.timelineData;
        const values = timeline.map(t => t.value[0]);
        
        // 计算增长率
        const recentValue = values[values.length - 1] || 0;
        const previousValue = values[0] || 1;
        const growthRate = Math.round(((recentValue - previousValue) / previousValue) * 100);

        return {
          timeline,
          currentValue: recentValue,
          growthRate,
          trendDirection: getTrendDirection(growthRate)
        };
      }

      return null;
    } catch (error) {
      logger.error(`获取关键词 "${keyword}" 趋势失败: ${error.message}`);
      return null;
    }
  }

  /**
   * 获取相关关键词
   * @param {string} keyword - 关键词
   * @returns {Promise<Array>}
   */
  async getRelatedKeywords(keyword) {
    try {
      const results = await googleTrends.relatedQueries({
        keyword,
        geo: 'CN',
        hl: 'zh-CN'
      });

      const parsedResults = JSON.parse(results);
      const relatedKeywords = [];

      if (parsedResults.default && parsedResults.default.rankedList) {
        for (const rankedList of parsedResults.default.rankedList) {
          for (const item of rankedList.rankedKeyword) {
            relatedKeywords.push({
              keyword: item.query,
              searchVolume: this.estimateSearchVolumeFromValue(item.value)
            });
          }
        }
      }

      return relatedKeywords;
    } catch (error) {
      logger.error(`获取相关关键词失败: ${error.message}`);
      return [];
    }
  }

  /**
   * 从流量字符串估算搜索量
   * @param {string} traffic - 流量字符串，如 "100K+", "50万+"
   * @returns {number}
   */
  estimateSearchVolume(traffic) {
    if (!traffic) return 5000;

    // 处理中文数字
    if (traffic.includes('万')) {
      const num = parseFloat(traffic.replace('万', '').replace('+', ''));
      return Math.round(num * 10000);
    }

    // 处理英文数字
    if (traffic.includes('K')) {
      const num = parseFloat(traffic.replace('K', '').replace('+', ''));
      return Math.round(num * 1000);
    }

    if (traffic.includes('M')) {
      const num = parseFloat(traffic.replace('M', '').replace('+', ''));
      return Math.round(num * 1000000);
    }

    // 默认值
    return 5000;
  }

  /**
   * 从流量字符串估算增长率
   * @param {string} traffic - 流量字符串
   * @returns {number}
   */
  estimateGrowthRate(traffic) {
    if (!traffic) return 50;
    
    // 简单估算：流量越大，增长率可能越高
    const volume = this.estimateSearchVolume(traffic);
    if (volume > 100000) return 150;
    if (volume > 50000) return 100;
    if (volume > 10000) return 75;
    return 50;
  }

  /**
   * 从Google Trends值估算搜索量
   * @param {number} value - Google Trends值 (0-100)
   * @returns {number}
   */
  estimateSearchVolumeFromValue(value) {
    // Google Trends的值是0-100的相对值
    // 假设100对应10000搜索量
    return Math.round(value * 100);
  }
}

module.exports = GoogleTrendsAdapter;
