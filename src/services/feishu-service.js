/**
 * 飞书服务模块
 */

const axios = require('axios');
const { config } = require('../config');
const logger = require('../utils/logger');
const { PLATFORM_NAMES, STATUS_NAMES, TREND_NAMES, COMPETITION_NAMES, CATEGORY_NAMES } = require('../config/constants');

class FeishuService {
  constructor() {
    this.baseUrl = 'https://open.feishu.cn/open-apis';
    this.appId = config.feishu.appId;
    this.appSecret = config.feishu.appSecret;
    this.tableId = config.feishu.tableId;
    this.appToken = config.feishu.appToken;
    this.accessToken = null;
    this.tokenExpireTime = 0;
  }

  /**
   * 检查飞书配置是否完整
   * @returns {boolean}
   */
  isConfigured() {
    return !!(this.appId && this.appSecret && this.tableId && this.appToken);
  }

  /**
   * 获取访问令牌
   * @returns {Promise<string>}
   */
  async getAccessToken() {
    // 如果令牌还有效，直接返回
    if (this.accessToken && Date.now() < this.tokenExpireTime) {
      return this.accessToken;
    }

    try {
      const response = await axios.post(
        `${this.baseUrl}/auth/v3/tenant_access_token/internal`,
        {
          app_id: this.appId,
          app_secret: this.appSecret
        },
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.code === 0) {
        this.accessToken = response.data.tenant_access_token;
        // 设置过期时间（提前5分钟刷新）
        this.tokenExpireTime = Date.now() + (response.data.expire - 300) * 1000;
        logger.info('飞书访问令牌获取成功');
        return this.accessToken;
      } else {
        throw new Error(response.data.msg || '获取访问令牌失败');
      }
    } catch (error) {
      logger.error(`获取飞书访问令牌失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 创建多维表格记录
   * @param {Object} keywordData - 关键词数据
   * @returns {Promise<Object>}
   */
  async createRecord(keywordData) {
    if (!this.isConfigured()) {
      logger.warn('飞书配置不完整，跳过同步');
      return null;
    }

    try {
      const token = await this.getAccessToken();
      
      // 构建飞书表格字段
      const fields = this.buildFields(keywordData);
      
      const response = await axios.post(
        `${this.baseUrl}/bitable/v1/apps/${this.appToken}/tables/${this.tableId}/records`,
        {
          fields
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.code === 0) {
        logger.info(`关键词 "${keywordData.keyword}" 已同步到飞书表格`);
        return response.data.data;
      } else {
        throw new Error(response.data.msg || '创建记录失败');
      }
    } catch (error) {
      logger.error(`同步关键词到飞书失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 批量创建记录
   * @param {Array} keywordsData - 关键词数据数组
   * @returns {Promise<Object>}
   */
  async batchCreateRecords(keywordsData) {
    if (!this.isConfigured()) {
      logger.warn('飞书配置不完整，跳过批量同步');
      return null;
    }

    if (!keywordsData || keywordsData.length === 0) {
      return null;
    }

    try {
      const token = await this.getAccessToken();
      
      // 构建记录数组
      const records = keywordsData.map(kw => ({
        fields: this.buildFields(kw)
      }));

      // 飞书API每次最多支持500条记录
      const batchSize = 500;
      const results = [];

      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        
        const response = await axios.post(
          `${this.baseUrl}/bitable/v1/apps/${this.appToken}/tables/${this.tableId}/records/batch_create`,
          { records: batch },
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            timeout: 30000
          }
        );

        if (response.data.code === 0) {
          results.push(...(response.data.data.records || []));
        }
      }

      logger.info(`批量同步 ${results.length} 条关键词到飞书表格`);
      return results;
    } catch (error) {
      logger.error(`批量同步关键词到飞书失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 更新记录
   * @param {string} recordId - 记录ID
   * @param {Object} keywordData - 关键词数据
   * @returns {Promise<Object>}
   */
  async updateRecord(recordId, keywordData) {
    if (!this.isConfigured()) {
      return null;
    }

    try {
      const token = await this.getAccessToken();
      const fields = this.buildFields(keywordData);
      
      const response = await axios.put(
        `${this.baseUrl}/bitable/v1/apps/${this.appToken}/tables/${this.tableId}/records/${recordId}`,
        { fields },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.code === 0) {
        logger.info(`关键词 "${keywordData.keyword}" 已在飞书表格中更新`);
        return response.data.data;
      } else {
        throw new Error(response.data.msg || '更新记录失败');
      }
    } catch (error) {
      logger.error(`更新飞书记录失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 删除记录
   * @param {string} recordId - 记录ID
   * @returns {Promise<boolean>}
   */
  async deleteRecord(recordId) {
    if (!this.isConfigured()) {
      return false;
    }

    try {
      const token = await this.getAccessToken();
      
      const response = await axios.delete(
        `${this.baseUrl}/bitable/v1/apps/${this.appToken}/tables/${this.tableId}/records/${recordId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          },
          timeout: 10000
        }
      );

      return response.data.code === 0;
    } catch (error) {
      logger.error(`删除飞书记录失败: ${error.message}`);
      return false;
    }
  }

  /**
   * 查询记录
   * @param {Object} options - 查询选项
   * @returns {Promise<Array>}
   */
  async searchRecords(options = {}) {
    if (!this.isConfigured()) {
      return [];
    }

    try {
      const token = await this.getAccessToken();
      
      const params = {
        field_names: ['keyword', 'source_platform']
      };

      if (options.filter) {
        params.filter = options.filter;
      }

      if (options.sort) {
        params.sort = options.sort;
      }

      const response = await axios.post(
        `${this.baseUrl}/bitable/v1/apps/${this.appToken}/tables/${this.tableId}/records/search`,
        params,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.code === 0) {
        return response.data.data.items || [];
      }

      return [];
    } catch (error) {
      logger.error(`查询飞书记录失败: ${error.message}`);
      return [];
    }
  }

  /**
   * 构建飞书表格字段
   * @param {Object} data - 关键词数据
   * @returns {Object}
   */
  buildFields(data) {
    return {
      '关键词': data.keyword || '',
      '搜索量': data.searchVolume || 0,
      '增长率': data.growthRate || 0,
      '来源平台': PLATFORM_NAMES[data.sourcePlatform] || data.sourcePlatform,
      '分类': CATEGORY_NAMES[data.category] || '其他',
      '趋势方向': TREND_NAMES[data.trendDirection] || '平稳',
      '发现时间': data.discoveryTime || new Date().toISOString(),
      '更新时间': data.lastUpdated || new Date().toISOString(),
      '状态': STATUS_NAMES[data.status] || '待处理',
      '备注': data.notes || '',
      '相关关键词': (data.relatedKeywords || []).join(', '),
      '竞争程度': COMPETITION_NAMES[data.competitionLevel] || '中'
    };
  }

  /**
   * 创建飞书多维表格（如果不存在）
   * @param {string} tableName - 表格名称
   * @returns {Promise<Object>}
   */
  async createTable(tableName = '新词发现') {
    if (!this.appId || !this.appSecret) {
      throw new Error('飞书配置不完整');
    }

    try {
      const token = await this.getAccessToken();
      
      // 创建多维表格
      const response = await axios.post(
        `${this.baseUrl}/bitable/v1/apps`,
        {
          name: tableName,
          folder_token: null // 根目录
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (response.data.code === 0) {
        const app = response.data.data.app;
        logger.info(`飞书多维表格创建成功: ${app.name}`);
        
        // 创建字段
        await this.createTableFields(app.token, app.table_id);
        
        return app;
      } else {
        throw new Error(response.data.msg || '创建表格失败');
      }
    } catch (error) {
      logger.error(`创建飞书多维表格失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 创建表格字段
   * @param {string} appToken - 应用Token
   * @param {string} tableId - 表格ID
   */
  async createTableFields(appToken, tableId) {
    const token = await this.getAccessToken();
    
    const fields = [
      { field_name: '关键词', type: 1 }, // 文本
      { field_name: '搜索量', type: 2 }, // 数字
      { field_name: '增长率', type: 2 }, // 数字
      { field_name: '来源平台', type: 3, // 单选
        property: {
          options: [
            { name: 'Google Trends' },
            { name: 'SEMrush' },
            { name: 'Ahrefs' },
            { name: 'SimilarWeb' },
            { name: '微信指数' },
            { name: '百度指数' },
            { name: '微博热搜' }
          ]
        }
      },
      { field_name: '分类', type: 3,
        property: {
          options: [
            { name: '科技' }, { name: '金融' }, { name: '健康' },
            { name: '教育' }, { name: '娱乐' }, { name: '体育' },
            { name: '旅游' }, { name: '美食' }, { name: '时尚' },
            { name: '其他' }
          ]
        }
      },
      { field_name: '趋势方向', type: 3,
        property: {
          options: [{ name: '上升' }, { name: '下降' }, { name: '平稳' }]
        }
      },
      { field_name: '发现时间', type: 5 }, // 日期
      { field_name: '更新时间', type: 5 },
      { field_name: '状态', type: 3,
        property: {
          options: [{ name: '待处理' }, { name: '已处理' }, { name: '已忽略' }]
        }
      },
      { field_name: '备注', type: 1 },
      { field_name: '相关关键词', type: 1 },
      { field_name: '竞争程度', type: 3,
        property: {
          options: [{ name: '低' }, { name: '中' }, { name: '高' }]
        }
      }
    ];

    for (const field of fields) {
      try {
        await axios.post(
          `${this.baseUrl}/bitable/v1/apps/${appToken}/tables/${tableId}/fields`,
          { field },
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        );
      } catch (error) {
        logger.warn(`创建字段 "${field.field_name}" 失败: ${error.message}`);
      }
    }
  }
}

module.exports = new FeishuService();
