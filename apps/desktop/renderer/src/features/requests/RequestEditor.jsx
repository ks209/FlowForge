import { Code } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AuthEditor } from './AuthEditor';
import { BodyEditor } from './BodyEditor';
import { CurlPanel } from './CurlPanel';
import { KeyValueEditor } from './KeyValueEditor';

const active = (rows) => rows.filter(({ enabled, name }) => enabled && name.trim()).length;

/** Everything about a request except its method and URL. `part` names the visible tab. */
export function RequestEditor({ definition, part, variables, onChange, onPartChange }) {
  const set = (changes) => onChange({ ...definition, ...changes });
  return (
    <Tabs value={part} onValueChange={onPartChange} className="flex h-full min-h-0 flex-col">
      <TabsList aria-label="Request parts">
        <TabsTrigger value="params" count={active(definition.params)}>
          Params
        </TabsTrigger>
        <TabsTrigger value="body" marked={definition.body.type !== 'NONE'}>
          Body
        </TabsTrigger>
        <TabsTrigger value="headers" count={active(definition.headers)} marked={definition.auth.type !== 'NONE'}>
          Headers & Auth
        </TabsTrigger>
        <TabsTrigger value="curl" className="ml-auto" title="The request as a cURL command">
          <Code className="size-3.5" />
          cURL
        </TabsTrigger>
      </TabsList>
      <TabsContent value="params" className="p-2">
        <KeyValueEditor label="Query parameters" rows={definition.params} onChange={(params) => set({ params })} />
      </TabsContent>
      <TabsContent value="headers" className="p-2">
        <div className="px-2 pb-1.5">
          <AuthEditor auth={definition.auth} onChange={(auth) => set({ auth })} />
        </div>
        <KeyValueEditor label="Headers" rows={definition.headers} onChange={(headers) => set({ headers })} />
      </TabsContent>
      <TabsContent value="body">
        <BodyEditor body={definition.body} onChange={(body) => set({ body })} />
      </TabsContent>
      <TabsContent value="curl">
        <CurlPanel definition={definition} variables={variables} />
      </TabsContent>
    </Tabs>
  );
}
