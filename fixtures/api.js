import axios from 'axios';

axios.defaults.adapter = async (config) => {
  if (config.url === '/info/pathway') return { config, data: { unrelated: true } };
  const { url } = config;
  const ok = (data) => ({ config, status: 200, data, headers: {} });
  function fail(status, data) {
    throw new axios.AxiosError('HTTP ' + status, undefined, config, null, {
      config,
      status,
      data,
    });
  }

  if (url === '/list/genome')
    return ok(
      'T01001\thsa; Homo sapiens (human)\nT01005\tptr; Pan troglodytes (chimpanzee)\n',
    );
  if (url === '/link/hsa/hsa00010')
    return ok('path:hsa00010\thsa:1\npath:hsa00010\thsa:2\n');
  if (url === '/list/pathway/hsa')
    return ok('hsa00010\tExample\nhsa00020\tOther\n');
  if (url === '/get/hsa00010')
    return ok(
      'ENTRY       hsa00010   Pathway\nNAME        Example\nGENE        1  first\n            2  second\n///\n',
    );
  if (url === '/get/ec:1.1.1.1')
    return ok(
      'ENTRY       EC 1.1.1.1  Enzyme\nREACTION    Example description\nCLASS       Class A\n            Subclass B\n///\n',
    );
  if (url === '/get/C00001')
    return ok(
      'ENTRY       C00001  Compound\nREACTION    R00001 R00002\n            R00003\n///\n',
    );
  if (url === '/get/R00001')
    return ok(
      'ENTRY       R00001  Reaction\nEQUATION    Example\nENZYME      1.1.1.1\n///\n',
    );
  if (url === '/get/hsa00020') return ok('<html>offline</html>');
  if (url === '/get/hsa00030') fail(503);
  if (url === '/get/hsa00010/image' && config.responseType === 'arraybuffer')
    return ok(Buffer.from('89504e470d0a1a0a', 'hex'));
  if (url === '/link/ko/hsa:1') return ok('hsa:1\tko:K00001\n');
  if (url === '/link/mmu/ko:K00001')
    return ok('ko:K00001\tmmu:2\nko:K00001\tmmu:3\n');
  if (url === '/conv/uniprot/hsa:1')
    return ok('hsa:1\tup:ABC\nhsa:1\tup:DEF\n');
  if (url === '/conv/uniprot/hsa') return ok('hsa:1\tup:ABC\n');
  if (url === '/link/pathway/cpd:C00001+cpd:C00002')
    return ok('cpd:C00001\tpath:map1\ncpd:C00001\tpath:map2\n');
  if (url === '/link/pathway/compound') return ok('cpd:C00001\tpath:map1\n');
  if (url === '/conv/empty/hsa' || url === '/link/empty/hsa') return ok('');
  if (url === '/conv/down/hsa' || url === '/link/down/hsa') fail(503);
  if (url === '/get/br:br00001/json')
    return ok({ name: 'Example', children: [] });
  throw new Error('Unexpected request ' + url);
};
