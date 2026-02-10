/**
 * 任务API路由
 */

const express = require('express');
const router = express.Router();
const keywordService = require('../services/keyword-service');
const schedulerService = require('../services/scheduler');

/**
 * GET /api/tasks
 * 获取任务列表
 */
router.get('/', (req, res) => {
  try {
    const { limit } = req.query;
    const tasks = keywordService.getTasks(limit ? parseInt(limit) : 10);
    
    res.json({
      success: true,
      data: tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/tasks/scheduler
 * 获取定时任务状态
 */
router.get('/scheduler', (req, res) => {
  try {
    const status = schedulerService.getStatus();
    
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/tasks/scheduler/start
 * 启动定时任务
 */
router.post('/scheduler/start', (req, res) => {
  try {
    schedulerService.start();
    
    res.json({
      success: true,
      message: '定时任务已启动'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/tasks/scheduler/stop
 * 停止定时任务
 */
router.post('/scheduler/stop', (req, res) => {
  try {
    schedulerService.stop();
    
    res.json({
      success: true,
      message: '定时任务已停止'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/tasks/trigger
 * 手动触发任务
 */
router.post('/trigger', async (req, res) => {
  try {
    const result = await schedulerService.triggerManually();
    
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

module.exports = router;
