/** Sent on window when AI assistants were let in or out, so what shows it can read it again. */
export const AGENT_CHANGED = 'reqo:agent-changed';

const DONE = {
  'projects:create': 'created a project',
  'collections:create': 'created a collection',
  'collections:rename': 'renamed a collection',
  'requests:create': 'saved a request',
  'requests:update': 'changed a request',
  'requests:delete': 'deleted a request',
  'requests:send': 'sent a request',
  'environments:create': 'created an environment',
  'environments:update': 'changed an environment',
  'workflows:create': 'created a workflow',
  'workflows:update': 'changed a workflow',
  'workflows:delete': 'deleted a workflow',
  'runs:start': 'ran a workflow',
  'runs:cancel': 'stopped a run',
};

/** What an assistant did, to follow "An assistant". */
export const describeOperation = (operation) => DONE[operation] ?? 'changed something';
