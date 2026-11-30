const { sql, config } = require('./db');

async function testConnection() {
    try {
        await sql.connect(config);
        console.log('✅ SQL Server connected successfully!');

        const result = await sql.query('SELECT DB_NAME() AS DatabaseName');
        console.log('Connected Database:', result.recordset[0].DatabaseName);

        await sql.close();
    } catch (error) {
        console.error('❌ Connection failed:', error.message);
    }
}

testConnection();