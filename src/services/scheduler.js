/**
 * 定时任务调度服务
 */

const cron = require('node-cron');
const { config } = require('../config');
const keywordService = require('./keyword-service');
const logger = require('../utils/logger');

class SchedulerService {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  /**
   * 启动定时任务
   */
  start() {
    if (this.isRunning) {
      logger.warn('定时任务已经在运行');
      return;
    }

    const cronExpression = config.scheduler.cron;
    
    // 验证cron表达式
    if (!cron.validate(cronExpression)) {
      logger.error(`无效的cron表达式: ${cronExpression}`);
      return;
    }

    // 创建定时任务
    const job = cron.schedule(cronExpression, async () => {
      logger.info('定时任务触发：开始获取关键词');
      try {
        await keywordService.fetchKeywordsFromAllPlatforms();
        logger.info('定时任务完成');
      } catch (error) {
        logger.error(`定时任务执行失败: ${error.message}`);
      }
    }, {
      scheduled: true,
      timezone: 'Asia/Shanghai'
    });

    this.jobs.set('main', job);
    this.isRunning = true;
    
    logger.info(`定时任务已启动，执行周期: ${cronExpression}`);
  }

  /**
   * 停止定时任务
   */
  stop() {
    for (const [name, job] of this.jobs) {
      job.stop();
      logger.info(`定时任务 "${name}" 已停止`);
    }
    this.jobs.clear();
    this.isRunning = false;
  }

  /**
   * 添加自定义定时任务
   * @param {string} name - 任务名称
   * @param {string} cronExpression - cron表达式
   * @param {Function} task - 任务函数
   */
  addJob(name, cronExpression, task) {
    if (this.jobs.has(name)) {
      logger.warn(`定时任务 "${name}" 已存在，将被覆盖`);
      this.removeJob(name);
    }

    if (!cron.validate(cronExpression)) {
      throw new Error(`无效的cron表达式: ${cronExpression}`);
    }

    const job = cron.schedule(cronExpression, async () => {
      logger.info(`定时任务 "${name}" 开始执行`);
      try {
        await task();
        logger.info(`定时任务 "${name}" 执行完成`);
      } catch (error) {
        logger.error(`定时任务 "${name}" 执行失败: ${error.message}`);
      }
    }, {
      scheduled: true,
      timezone: 'Asia/Shanghai'
    });

    this.jobs.set(name, job);
    logger.info(`定时任务 "${name}" 已添加，执行周期: ${cronExpression}`);
  }

  /**
   * 移除定时任务
   * @param {string} name - 任务名称
   */
  removeJob(name) {
    const job = this.jobs.get(name);
    if (job) {
      job.stop();
      this.jobs.delete(name);
      logger.info(`定时任务 "${name}" 已移除`);
    }
  }

  /**
   * 获取所有任务状态
   * @returns {Object}
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      jobsCount: this.jobs.size,
      jobs: Array.from(this.jobs.keys()),
      cronExpression: config.scheduler.cron
    };
  }

  /**
   * 手动触发一次任务
   */
  async triggerManually() {
    logger.info('手动触发关键词获取任务');
    try {
      const result = await keywordService.fetchKeywordsFromAllPlatforms();
      return result;
    } catch (error) {
      logger.error(`手动触发任务失败: ${error.message}`);
      throw error;
    }
  }
}

module.exports = new SchedulerService();
