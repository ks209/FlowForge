import { createServer } from 'node:http';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { expect, test } from '@playwright/test';
import { backendState, launch, openSection } from './app.mjs';

const serverPath = path.resolve(import.meta.dirname, '..', '..', 'mcp', 'server.mjs');

let api;
let baseUrl;
test.beforeAll(async () => {
  api = createServer((request, response) => {
    response.writeHead(request.headers.authorization === 'Bearer s3cret' ? 200 : 401, { 'Content-Type': 'application/json' });
    response.end('{"orders":[{"id":1}]}');
  });
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${api.address().port}`;
});
test.afterAll(() => api.close());

test('lets Claude build and run a workflow through the MCP server, without seeing secrets', async ({}, testInfo) => {
  const userData = testInfo.outputPath('user-data');
  const { app, page } = await launch(userData);
  await expect(backendState(page)).toHaveText('Backend ready');

  await openSection(page, 'Settings');
  await page.getByRole('checkbox', { name: /Let AI assistants use Reqo/ }).check();
  await expect(page.getByText(/claude mcp add reqo -- node/)).toBeVisible();
  await expect(page.getByText('AI assistants can use Reqo')).toBeVisible();

  // As Claude Desktop or Claude Code would: start the server and talk to it on stdio.
  const client = new Client({ name: 'e2e', version: '1' });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [serverPath],
      env: { ...process.env, REQO_AGENT_FILE: path.join(userData, 'agent.json') },
    }),
  );
  const use = async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    const text = result.content[0].text;
    if (result.isError) throw new Error(`${name}: ${text}`);
    return text.startsWith('{') || text.startsWith('[') ? JSON.parse(text) : text;
  };

  const project = await use('create_project', { name: 'Made by Claude' });
  const environment = await use('save_environment', {
    projectId: project.id,
    name: 'Local',
    variables: [
      { name: 'baseUrl', value: baseUrl },
      { name: 'token', value: 's3cret', secret: true },
    ],
  });
  expect(JSON.stringify(environment)).not.toContain('s3cret');
  const collection = await use('create_collection', { projectId: project.id, name: 'Orders' });
  const request = await use('save_request', {
    collectionId: collection.id,
    name: 'List orders',
    definition: { method: 'GET', url: '{{baseUrl}}/orders', auth: { type: 'BEARER', token: '{{token}}' } },
  });
  const sent = await use('send_request', { requestId: request.id, environmentId: environment.id, projectId: project.id });
  expect(sent.response.status).toBe(200);

  const workflow = await use('save_workflow', {
    projectId: project.id,
    name: 'Orders check',
    steps: [
      { id: 'list', y: 0, config: { type: 'HTTP_REQUEST', requestId: request.id } },
      { id: 'check', y: 120, config: { type: 'ASSERTION', from: 'list', checks: [{ source: 'STATUS', path: '', operator: 'EQUALS', expected: '200' }] } },
    ],
    connections: [{ source: 'list', target: 'check' }],
  });
  expect(workflow.problems).toEqual([]);
  const run = await use('run_workflow', { workflowId: workflow.id, environmentId: environment.id });
  expect(run).toMatch(/: PASSED/);
  expect(run).toMatch(/PASSED List orders → 200 OK/);

  // Reqo shows it at once, in the project Claude made.
  await expect(page.getByRole('status').filter({ hasText: 'An assistant' })).toBeVisible();
  await openSection(page, 'Workflow Builder');
  await page.keyboard.press('Control+p');
  await page.getByRole('combobox', { name: 'Go to' }).fill('orders check');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Workflow name')).toHaveValue('Orders check');

  // Deleting a project is left to people.
  const { tools } = await client.listTools();
  expect(tools.map(({ name }) => name)).not.toContain('delete_project');

  // Turned off, Claude is told how to let it in again.
  await openSection(page, 'Settings');
  await page.getByRole('checkbox', { name: /Let AI assistants use Reqo/ }).uncheck();
  const refused = await client.callTool({ name: 'list_projects', arguments: {} });
  expect(refused.isError).toBe(true);
  expect(refused.content[0].text).toMatch(/turn on "Let AI assistants use Reqo"/);

  await client.close();
  await app.close();
});
