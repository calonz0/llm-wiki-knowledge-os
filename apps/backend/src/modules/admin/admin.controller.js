const adminService = require('./admin.service');

async function getStatus(req, res) {
  const status = await adminService.getSystemStatus();
  res.json(status);
}

module.exports = { getStatus };
