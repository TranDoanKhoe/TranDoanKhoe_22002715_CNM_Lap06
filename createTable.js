const { DynamoDBClient, CreateTableCommand } = require('@aws-sdk/client-dynamodb');
const { TABLE_NAME } = require('./models/productModel');

const client = new DynamoDBClient({
    region: 'local',
    endpoint: 'http://localhost:8000',
    credentials: {
        accessKeyId: 'fakeMyKeyId',
        secretAccessKey: 'fakeSecretAccessKey'
    }
});

const params = {
    TableName: TABLE_NAME,
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
    AttributeDefinitions: [{ AttributeName: "id", AttributeType: "S" }],
    ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
};

(async() => {
    try {
        const command = new CreateTableCommand(params);
        const data = await client.send(command);
        console.log("Tạo bảng Products thành công!");
    } catch (err) {
        console.error("Lỗi tạo bảng:", JSON.stringify(err, null, 2));
    }
})();