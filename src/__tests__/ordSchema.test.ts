import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { describe, it } from 'node:test'
import { ordConfigurationSchema, ordDocumentSchema } from '@open-resource-discovery/specification'
import { Ajv } from 'ajv'
import type { FormatsPlugin } from 'ajv-formats'
import { inject } from './testClient.ts'

const ajv = new Ajv({ strict: false, allErrors: true })
const addFormats: FormatsPlugin = createRequire(import.meta.url)('ajv-formats')
addFormats(ajv)
const validateDocument = ajv.compile(ordDocumentSchema)
const validateConfiguration = ajv.compile(ordConfigurationSchema)

describe('Published ORD 1.18 metadata', () => {
  it('serves a configuration matching the published schema', async () => {
    const response = await inject({ method: 'GET', url: '/.well-known/open-resource-discovery' })
    assert.equal(response.statusCode, 200)
    assert.ok(validateConfiguration(JSON.parse(response.payload)), JSON.stringify(validateConfiguration.errors))
  })

  for (const [perspective, credentials] of [
    ['system-version', undefined],
    ['system-instance', 'foo:bar'],
    ['system-instance', 'bar:foo'],
  ] as const) {
    it(`serves a valid ${perspective} document${credentials ? ` for ${credentials.split(':')[0]}` : ''}`, async () => {
      const response = await inject({
        method: 'GET',
        url: `/open-resource-discovery/v1/documents/${perspective}`,
        headers: credentials ? { Authorization: `Basic ${Buffer.from(credentials).toString('base64')}` } : undefined,
      })
      assert.equal(response.statusCode, 200)
      const document = JSON.parse(response.payload)
      assert.equal(document.openResourceDiscovery, '1.18')
      assert.equal(document.perspective, perspective)
      assert.ok(validateDocument(document), JSON.stringify(validateDocument.errors))
    })
  }
})
