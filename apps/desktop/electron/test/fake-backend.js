// Stands in for the Spring Boot JAR, following the same process contract. FAKE_MODE picks the behaviour.
const http = require('node:http');

const mode = process.env.FAKE_MODE;
if (mode === 'exit') process.exit(3);

const server = http.createServer((request, response) => {
  if (request.headers['x-flowforge-token'] !== process.env.FLOWFORGE_AUTH_TOKEN) {
    response.writeHead(401).end();
    return;
  }
  if (request.url === '/crash') process.exit(7);
  if (request.url === '/invalid') {
    response.writeHead(400).end(
      JSON.stringify({ code: 'VALIDATION_FAILED', detail: 'Not valid.', errors: { name: 'Required.' } }),
    );
    return;
  }
  response.writeHead(200).end(JSON.stringify({ status: 'UP', version: '9.9.9', pid: process.pid }));
});

if (mode !== 'silent') {
  server.listen(0, '127.0.0.1', () => {
    console.log('some ordinary log line');
    console.log(`FLOWFORGE_READY port=${server.address().port}`);
  });
}

process.stdin.resume();
process.stdin.on('end', () => {
  if (mode !== 'stubborn') process.exit(0);
});
if (mode === 'stubborn' || mode === 'silent') setInterval(() => {}, 1000);
