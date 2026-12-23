// ビルド専用。CLI は生成した表と composeDocuments を同期で使用する。
const targets = [
  'schemas', 'responses', 'parameters', 'examples', 'requestBodies', 'headers',
  'securitySchemes', 'links', 'callbacks', 'pathItems', 'x-*',
].map(section => '/components/' + section + '/*');

export function compositionBindings(methods) {
  const contract = 'micro.document@1.0.0';
  return [
    { contract, files: ['openapi.yaml'], compose: { refs: { method: 'bundle', targets } } },
    { contract, files: ['expanded.yaml'], compose: {
      overlay: methods.map(method => ({
        select: '/paths/*/' + method, file: 'overlay.yaml', value: '',
        refs: { method: 'bundle', targets, local: 'document' },
        merge: {
          '': 'shallow', '/responses': 'shallow',
          '/parameters': { method: 'concat', key: ['name', 'in'], resolveRefs: true },
        },
      })),
    } },
    ...configBindings(),
  ];
}

// 設定の継承。先に宣言した文書の値を採り、値が無いか null の member だけを後の規則が補う。
// src/composition/config.ts は、この並びの番号で binding を選ぶ。
function configBindings() {
  const contract = 'micro.configSources@1.0.0';
  const inherit = (file, sources, rest) => ({ contract, files: [file], compose: {
    defaultValues: [
      ...sources.map(([from, members]) => ({ select: '/resolved/*', from, ...(members && { members }) })),
      ...(rest ? [{ select: '/resolved/*', values: rest }] : []),
    ],
  } });
  const moduleMembers = Object.fromEntries(Object.entries({
    contractOutput: '/contract/output',
    contractPublicOutput: '/contractPublic/output',
    serviceTemplate: '/contract/serviceTemplate',
    serverOutput: '/server/output',
    serverTemplate: '/server/template',
    servicesPath: '/server/servicesPath',
    frontendOutput: '/frontend/output',
    frontendTemplate: '/frontend/template',
    client: '/frontend/client',
    service: '/frontend/service',
  }).map(([name, from]) => [name, { from }]));
  return [
    inherit('module.yaml', [['/module', moduleMembers], ['/defaults', moduleMembers]], {
      contractOutput: 'packages/contract/{module}',
      contractPublicOutput: 'packages/contract-published/{module}',
      serverOutput: 'server/src/{module}/routes.generated.ts',
      servicesPath: 'fastify.services.{module}',
      frontendOutput: 'frontend/src/{module}',
      client: 'api.generated.ts',
      service: 'service.generated.ts',
    }),
    inherit('output.yaml', [['/module'], ['/defaults']],
      { output: '', template: '', overwrite: true, condition: 'always', enabled: true }),
    { contract, files: ['name.yaml'], compose: { placeholders: [{
      select: '/resolved/*/value',
      names: { module: '{1}', Module: '{1|capitalize}', MODULE: '{1|upperSnake}' },
    }] } },
    inherit('guardrails.yaml', [['/config'], ['/defaults']]),
  ];
}

export function compositionTables(methods, apiSchema, publicationSchema) {
  return [
    '// ssot-contracts で解決した契約から生成。',
    'export const methods = ' + JSON.stringify(methods) + ' as const;',
    "export const operationExtensions: readonly string[] = " + JSON.stringify(Object.keys(apiSchema.properties)) + ";",
    "export const publicationMarkers: readonly string[] = " + JSON.stringify(Object.keys(publicationSchema.properties.request.properties)) + ";",
    '',
  ].join('\n');
}
