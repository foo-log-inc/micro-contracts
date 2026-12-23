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
  ];
}

// 自由な config の値を走査せず、診断は入力キーの順に出せるようにする。
function keys(schema) {
  if (schema.additionalProperties === false) {
    return Object.fromEntries(Object.entries(schema.properties).map(([key, value]) => [key, keys(value)]));
  }
  return schema.additionalProperties ? { '*': keys(schema.additionalProperties) } : null;
}

export function compositionTables(methods, configSchema, apiSchema, publicationSchema) {
  return [
    '// ssot-contracts で解決した契約から生成。',
    'export const methods = ' + JSON.stringify(methods) + ' as const;',
    "export const operationExtensions: readonly string[] = " + JSON.stringify(Object.keys(apiSchema.properties)) + ";",
    "export const publicationMarkers: readonly string[] = " + JSON.stringify(Object.keys(publicationSchema.properties.request.properties)) + ";",
    'export const configKeys = ' + JSON.stringify(keys(configSchema), null, 2) + ';',
    '',
  ].join('\n');
}
