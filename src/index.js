/**
 * 新词发现工具 - 主入口文件
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const { config, validateConfig } = require('./config');
const logger = require('./utils/logger');
const schedulerService = require('./services/scheduler');
const { initDatabase } = require('./models/database');

// 导入路由
const keywordsRouter = require('./routes/keywords');
const tasksRouter = require('./routes/tasks');
const settingsRouter = require('./routes/settings');

// 创建Express应用
const app = express();

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 请求日志
app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.url}`);
  next();
});

// 静态文件服务（前端）
app.use(express.static(path.join(__dirname, '../public')));

// API路由
app.use('/api/keywords', keywordsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/settings', settingsRouter);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString()
  });
});

// SPA回退（所有非API请求返回index.html）
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// 错误处理
app.use((err, req, res, next) => {
  logger.error(`服务器错误: ${err.message}`);
  res.status(500).json({
    success: false,
    error: config.server.nodeEnv === 'development' ? err.message : '服务器内部错误'
  });
});

// 启动服务器
async function startServer() {
  const port = config.server.port;
  
  // 验证配置
  const configValidation = validateConfig();
  if (!configValidation.valid) {
    configValidation.errors.forEach(error => logger.warn(error));
  }

  try {
    // 初始化数据库
    logger.info('正在初始化数据库...');
    await initDatabase();
    logger.info('数据库初始化完成');

    // 启动HTTP服务器
    app.listen(port, () => {
      logger.info(`服务器已启动: http://localhost:${port}`);
      logger.info(`API文档: http://localhost:${port}/api/health`);
      
      // 启动定时任务
      if (config.scheduler.cron) {
        schedulerService.start();
        logger.info(`定时任务已配置: ${config.scheduler.cron}`);
      }
    });
  } catch (error) {
    logger.error(`启动失败: ${error.message}`);
    process.exit(1);
  }
}

// 处理未捕获的异常
process.on('uncaughtException', (error) => {
  logger.error(`未捕获的异常: ${error.message}`);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error(`未处理的Promise拒绝: ${reason}`);
});

// 启动
startServer();

module.exports = app;
