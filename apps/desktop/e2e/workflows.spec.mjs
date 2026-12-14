import { expect, test } from '@playwright/test';
import { backendState, launch, openSection } from './app.mjs';

const step = (page, name) => page.locator('.react-flow__node').filter({ hasText: name });
const connections = (page) => page.locator('.react-flow__edge');
const settings = (page) => page.getByRole('complementary', { name: 'Step settings' });
const add = (page, name) => page.getByRole('list', { name: 'Steps' }).getByRole('button', { name, exact: true }).click();

async function drag(page, from, to) {
  const start = await from.boundingBox();
  const end = await to.boundingBox();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 12 });
  await page.mouse.up();
}

async function createWorkflow(page) {
  await page.getByRole('textbox', { name: 'URL', exact: true }).fill('http://127.0.0.1:1/login');
  await page.keyboard.press('Control+S');
  await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await openSection(page, 'Workflow Builder');
  await page.getByRole('button', { name: 'Create a workflow' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Order flow');
  await page.getByRole('dialog').getByRole('button', { name: 'Create workflow' }).click();
  await expect(page.getByLabel('Workflow name')).toHaveValue('Order flow');
}

test('builds a workflow on the canvas that survives a restart', async ({}, testInfo) => {
  const userDataDir = testInfo.outputPath('user-data');
  const { app, page } = await launch(userDataDir);
  const errors = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await expect(backendState(page)).toHaveText('Backend ready');
  await createWorkflow(page);

  await add(page, 'Request');
  await expect(step(page, 'Request')).toContainText('Choose a request.');
  await settings(page).getByLabel('Request').selectOption({ label: 'GET login' });
  await add(page, 'Extract');
  await settings(page).getByLabel('Variable name').fill('token');
  await settings(page).getByLabel('Path').fill('$.token');
  await add(page, 'Condition');
  await settings(page).getByLabel('If').fill('{{token}}');
  await settings(page).getByLabel('Comparison').selectOption('exists');
  await page.keyboard.press('Escape');
  await page.keyboard.press('3'); // Check
  await expect(connections(page)).toHaveCount(3);
  await page.waitForTimeout(400); // until the view has moved

  // A step of its own, dragged from the list, then connected by hand to the other way out.
  const canvas = page.locator('.react-flow__pane');
  const box = await canvas.boundingBox();
  await page
    .getByRole('list', { name: 'Steps' })
    .getByRole('button', { name: 'Mock response' })
    .dragTo(canvas, { targetPosition: { x: box.width / 2, y: box.height - 90 } });
  await expect(step(page, 'Mock response')).toBeVisible();
  await expect(connections(page)).toHaveCount(3);
  await drag(page, step(page, 'Condition').locator('[data-handleid="FALSE"]'), step(page, 'Mock response').locator('.target'));
  await expect(connections(page)).toHaveCount(4);

  // Back to the start would be a loop.
  await drag(page, step(page, 'Check').locator('.source'), step(page, 'login').locator('.target'));
  await expect(page.getByText('That would make a loop.')).toBeVisible();
  await expect(connections(page)).toHaveCount(4);

  // Moving, and undoing it.
  // Measured from another step, because the canvas scrolls while dragging near its edge.
  const distance = async () => {
    const [moved, fixed] = [await step(page, 'Mock response').boundingBox(), await step(page, 'Condition').boundingBox()];
    return moved && fixed && Math.round(moved.x - fixed.x);
  };
  const before = await distance();
  await drag(page, step(page, 'Mock response'), page.locator('.react-flow__controls'));
  await expect.poll(distance).not.toBe(before);
  await page.keyboard.press('Control+Z');
  await expect.poll(distance).toBe(before);

  await step(page, 'Check').click();
  await page.keyboard.press('Delete');
  await expect(step(page, 'Check')).toHaveCount(0);
  await expect(connections(page)).toHaveCount(3);
  await page.keyboard.press('Control+Z');
  await expect(connections(page)).toHaveCount(4);

  await step(page, 'Condition').click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await expect(page.getByText('That would make a loop.')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('workflow.png') });
  expect(errors).toEqual([]);

  // Closing at once must not lose the last change.
  await page.getByLabel('Workflow name').fill('Checkout flow');
  const closed = app.waitForEvent('close');
  await app.evaluate(({ BrowserWindow }) => void setTimeout(() => BrowserWindow.getAllWindows()[0].close(), 0));
  await closed;

  const second = await launch(userDataDir);
  await expect(backendState(second.page)).toHaveText('Backend ready');
  await openSection(second.page, 'Workflow Builder');
  await second.page.getByRole('button', { name: 'Checkout flow', exact: true }).click();
  await expect(second.page.locator('.react-flow__node')).toHaveCount(5);
  await expect(connections(second.page)).toHaveCount(4);
  await expect(step(second.page, 'Extract')).toContainText('token');
  await second.page.evaluate(() => window.flowforge.appearance.setTheme('light'));
  await second.page.waitForTimeout(400); // until the colours have changed
  await second.page.screenshot({ path: testInfo.outputPath('workflow-light.png') });
  await second.app.close();
});

test('stays responsive with 500 steps', async ({}, testInfo) => {
  const { app, page } = await launch(testInfo.outputPath('user-data'));
  await expect(backendState(page)).toHaveText('Backend ready');
  await createWorkflow(page);
  await page.evaluate(async () => {
    const [project] = (await window.flowforge.projects.list()).data;
    const [{ id }] = (await window.flowforge.workflows.list(project.id)).data;
    const nodes = Array.from({ length: 500 }, (_, i) => ({
      id: `n${i}`,
      name: `Step ${i}`,
      x: (i % 25) * 270,
      y: Math.floor(i / 25) * 110,
      config: { type: 'DELAY', milliseconds: 1 },
    }));
    const edges = nodes.slice(1).map((node, i) => ({ source: nodes[i].id, target: node.id, branch: null }));
    const result = await window.flowforge.workflows.update(id, { name: 'Large', nodes, edges });
    if (!result.ok) throw new Error(JSON.stringify(result.error));
  });
  await page.reload();
  await openSection(page, 'Workflow Builder');
  await page.getByRole('button', { name: 'Large', exact: true }).click();
  await expect(step(page, 'Step 212')).toBeVisible();

  const started = Date.now();
  await drag(page, step(page, 'Step 212'), step(page, 'Step 290'));
  const took = Date.now() - started;
  console.log(`500 steps: a drag of 12 moves took ${took} ms`);
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  expect(took).toBeLessThan(3000);
  await app.close();
});
