import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'test', version: '1' });
before(async () => {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ['--import', './fixtures/api.js', 'build/index.js'],
    }),
  );
  const { tools } = await client.listTools();
  assert.equal(tools.length, 33);
  assert.deepEqual((await client.listResources()).resources, []);
});
after(() => client.close());

async function call(method, args) {
  const result = await client.callTool({ name: method, arguments: args });
  const text = result.content[0].text;
  if (result.isError) throw new Error(text);
  return JSON.parse(text);
}

test('rejects unknown arguments before contacting the service', async () => {
  await assert.rejects(
    call('get_database_info', { query: 'test', unknown: true }),
    /additional|unexpected/i,
  );
});

test('keeps repeated link rows and flat-file continuation lines', async () => {
  const result = await call('get_pathway_genes', { pathway_id: 'hsa00010' });
  assert.equal(result.gene_count, 2);
  assert.deepEqual(result.genes['path:hsa00010'], ['hsa:1', 'hsa:2']);
  const entry = await call('get_pathway_info', { pathway_id: 'hsa00010' });
  assert.equal(entry.gene['2'], 'second');
});
test('lists organism codes and names from the genome catalogue', async () => {
  const result = await call('list_organisms', { limit: 1 });
  assert.equal(result.total_organisms, 2);
  assert.equal(result.returned_count, 1);
  assert.deepEqual(result.organisms, { T01001: 'hsa\tHomo sapiens (human)' });
});
test('uses organism lists and KO targets in secondary lookups', async () => {
  const result = await call('search_pathways', {
    organism_code: 'hsa',
    query: 'example',
  });
  assert.deepEqual(result.pathways, { hsa00010: 'Example' });
  const links = await call('get_gene_orthologs', {
    gene_id: 'hsa:1',
    target_organisms: ['mmu'],
  });
  assert.equal(links.ortholog_count, 2);
  const conversions = await call('convert_identifiers', {
    source_db: 'hsa',
    target_db: 'uniprot',
    identifiers: ['1'],
  });
  assert.equal(conversions.conversion_count, 2);
});
test('preserves images and parses BRITE JSON', async () => {
  const result = await client.callTool({
    name: 'get_pathway_info',
    arguments: { pathway_id: 'hsa00010', format: 'image' },
  });
  assert.equal(result.content[0].mimeType, 'image/png');
  assert.equal(result.content[0].data, 'iVBORw0KGgo=');
  assert.equal(
    (await call('get_brite_info', { brite_id: 'br00001' })).name,
    'Example',
  );
});
test('reports HTML and failed batches', async () => {
  await assert.rejects(
    call('get_pathway_info', { pathway_id: 'hsa00020' }),
    /HTML/,
  );
  await assert.rejects(
    call('batch_entry_lookup', { entry_ids: ['hsa00030'] }),
    /503/,
  );
  await assert.rejects(
    call('search_pathways', { query: 'x', max_results: 1.5 }),
  );
});

test('distinguishes enzyme descriptions, compound lists and unparsed fields', async () => {
  const enzyme = await call('get_enzyme_info', { ec_number: '1.1.1.1' });
  assert.equal(enzyme.entry, 'ec:1.1.1.1');
  assert.equal(enzyme.type, 'Enzyme');
  assert.deepEqual(enzyme.reaction, ['Example description']);
  assert.deepEqual(enzyme.fields.class, ['Class A', 'Subclass B']);
  const compound = await call('get_compound_info', { compound_id: 'C00001' });
  assert.deepEqual(compound.reaction, ['R00001', 'R00002', 'R00003']);
  const reaction = await call('get_reaction_info', { reaction_id: 'R00001' });
  assert.deepEqual(reaction.fields.equation, ['Example']);
  assert.deepEqual(reaction.fields.enzyme, ['1.1.1.1']);
  await assert.rejects(
    call('get_pathway_genes', { pathway_id: 'map00010' }),
    /pattern/i,
  );
});

test('rejects an invalid provider record', async () => {
  await assert.rejects(call('get_database_info', { database: 'pathway' }), /Invalid KEGG/i);
});
test('maps selected entries or whole databases for conversions and links', async () => {
  assert.deepEqual(
    await call('convert_identifiers', { source_db: 'hsa', target_db: 'uniprot' }),
    {
      source_db: 'hsa',
      target_db: 'uniprot',
      conversion_count: 1,
      conversions: { 'hsa:1': 'up:ABC' },
    },
  );
  assert.deepEqual(
    await call('find_related_entries', {
      source_db: 'compound',
      target_db: 'pathway',
      source_entries: ['C00001', 'cpd:C00002'],
    }),
    {
      source_db: 'compound',
      target_db: 'pathway',
      link_count: 2,
      links: { 'cpd:C00001': ['path:map1', 'path:map2'] },
    },
  );
  const all = await call('find_related_entries', {
    source_db: 'compound',
    target_db: 'pathway',
  });
  assert.equal(all.link_count, 1);
});
test('conversions and links report empty results and outages separately', async () => {
  for (const [name, countKey, failure] of [
    ['convert_identifiers', 'conversion_count', /Failed to convert identifiers/],
    ['find_related_entries', 'link_count', /Failed to find related entries/],
  ]) {
    const empty = await call(name, { source_db: 'hsa', target_db: 'empty' });
    assert.equal(empty[countKey], 0);
    await assert.rejects(
      call(name, { source_db: 'hsa', target_db: 'down' }),
      failure,
    );
  }
});
