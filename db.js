const sql = require('mssql/msnodesqlv8')

const config = {
  server: 'localhost\\SQLEXPRESS',

  database: 'FreshFromFarmer',

  options: {
    trustedConnection: true,
    trustServerCertificate: true,
  },

  driver: 'msnodesqlv8',
}

module.exports = {
  sql,
  config,
}