const { getEnvironment } = require("../config/environments");

const { baseURL } = getEnvironment();

module.exports = {
  baseURL,
  login: `${baseURL}/login`,
  dashboard: `${baseURL}/`,
  inventory: `${baseURL}/inventory`,
  userManagement: `${baseURL}/users`,
  assetManagement: `${baseURL}/assets`,
  // Routes below were verified against the authenticated QA application
  // (Phase 2 exploration, sidebar and route snapshots). Compliance sub-areas
  // are query-parameter routes (/compliance?tab=<area>) and are intentionally
  // NOT registered as separate paths.
  requestApprovals: `${baseURL}/approval`,
  employeeSupport: `${baseURL}/support`,
  configuration: `${baseURL}/configuration`,
  roleManagement: `${baseURL}/roles`,
  hrRequests: `${baseURL}/hrrequests`,
  incidentReports: `${baseURL}/incidentReports`,
  reports: `${baseURL}/inventoryReports`,
  requestTracker: `${baseURL}/requestTracker`,
  purchaseModule: `${baseURL}/purchaseModule`,
  compliance: `${baseURL}/compliance`,
  profile: `${baseURL}/profile`,
};
