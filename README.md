# Unofficial KEGG MCP server

List databases and organisms, search entries and retrieve linked records.

Check the [KEGG access conditions](https://www.kegg.jp/kegg/rest/) before sending live queries. Keep the database prefix on each identifier.

## Connect a client

Use Node.js 26 or later. Run these commands in the repository directory.

```sh
npm ci
npm test
```

Replace `/absolute/path/to` with the directory that contains your checkout. Add this entry to your client’s Model Context Protocol (MCP) configuration. The client starts the server over standard input and output.

```json
{
  "mcpServers": {
    "kegg": {
      "command": "node",
      "args": [
        "/absolute/path/to/kegg-mcp-server/build/index.js"
      ]
    }
  }
}
```

## Try a request

Select `list_organisms` in your MCP client. Pass this JSON as the tool arguments.

```json
{
  "limit": 2
}
```

## Use with BioClaw

Set `KEGG_MCP_SERVER_PATH` in BioClaw’s `.env` to the absolute path of this checkout. Run `npm run test:pathways` from BioClaw to check the [whole suite](https://github.com/DanielTillett/bioclaw/blob/main/docs/servers.md). Prepare the other servers in the suite first.

## Operation reference

The server exposes 33 tools and 33 operations.

These tools take arguments directly. Use `tools/list` for the full schema. A dash means that the schema has no required fields.

| Tool | Required fields |
| --- | --- |
| `get_database_info` | `database` |
| `list_organisms` | — |
| `search_pathways` | `query` |
| `get_pathway_info` | `pathway_id` |
| `get_pathway_genes` | `pathway_id` |
| `search_genes` | `query` |
| `get_gene_info` | `gene_id` |
| `search_compounds` | `query` |
| `get_compound_info` | `compound_id` |
| `search_reactions` | `query` |
| `get_reaction_info` | `reaction_id` |
| `search_enzymes` | `query` |
| `get_enzyme_info` | `ec_number` |
| `search_diseases` | `query` |
| `get_disease_info` | `disease_id` |
| `search_drugs` | `query` |
| `get_drug_info` | `drug_id` |
| `get_drug_interactions` | `drug_ids` |
| `search_modules` | `query` |
| `get_module_info` | `module_id` |
| `search_ko_entries` | `query` |
| `get_ko_info` | `ko_id` |
| `search_glycans` | `query` |
| `get_glycan_info` | `glycan_id` |
| `search_brite` | `query` |
| `get_brite_info` | `brite_id` |
| `get_pathway_compounds` | `pathway_id` |
| `get_pathway_reactions` | `pathway_id` |
| `get_compound_reactions` | `compound_id` |
| `get_gene_orthologs` | `gene_id` |
| `batch_entry_lookup` | `entry_ids` |
| `convert_identifiers` | `source_db`, `target_db` |
| `find_related_entries` | `source_db`, `target_db` |

## Read a resource

If your client supports MCP resources, call `resources/templates/list` to see the available templates. Replace the fields in braces with your values and use `resources/read` to retrieve a record.

- `kegg://pathway/{pathway_id}`
- `kegg://gene/{org}:{gene_id}`
- `kegg://compound/{compound_id}`
- `kegg://search/{database}/{query}`

## Examples

These examples use shorthand for MCP calls. Select the named tool and pass the fields in parentheses as arguments in your client.

### Pathway analysis

```
# Search for glycolysis pathways
search_pathways(query="glycolysis")

# Get human glycolysis pathway
get_pathway_info(pathway_id="hsa00010")

# Get genes in human glycolysis pathway
get_pathway_genes(pathway_id="hsa00010")
```

### Gene Research

```
# Search for insulin genes
search_genes(query="insulin", organism_code="hsa")

# Get detailed information for human insulin gene
get_gene_info(gene_id="hsa:3630", include_sequences=true)
```

### Compound Investigation

```
# Search for glucose compounds
search_compounds(query="glucose")

# Get glucose compound information
get_compound_info(compound_id="C00031")

# Search by molecular formula
search_compounds(query="C6H12O6", search_type="formula")
```

### Cross-Database Integration

```
# Convert KEGG gene IDs to NCBI Gene IDs
convert_identifiers(source_db="hsa", target_db="ncbi-geneid")

# Find pathways related to specific genes
find_related_entries(source_db="genes", target_db="pathway", source_entries=["hsa:3630"])
```

## Supported organisms

The server supports all organisms in KEGG, including:

- **Human** (hsa): Homo sapiens
- **Mouse** (mmu): Mus musculus
- **Rat** (rno): Rattus norvegicus
- **E. coli** (eco): Escherichia coli
- **Yeast** (sce): Saccharomyces cerevisiae
- **5000+ other organisms**

## Data types

### Pathways

- Reference pathways (map)
- Organism-specific pathways
- KEGG Orthology pathways (ko)
- Enzyme classification pathways (ec)

### Genes

- Protein-coding genes
- RNA genes
- Pseudogenes
- Gene sequences (amino acid and nucleotide)

### Compounds

- Small molecules
- Metabolites
- Chemical structures
- Molecular properties

## Error handling

The server includes comprehensive error handling:

- Input validation for all parameters
- Graceful handling of API timeouts
- Detailed error messages for debugging
- Fallback mechanisms for optional data

## Performance

- **Rate Limiting**: Respectful API usage with appropriate delays
- **Batch Processing**: Efficient handling of multiple entries
- **Caching**: Optional caching for frequently accessed data
- **Timeouts**: 30-second timeout for API requests

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- KEGG Database: Kanehisa Laboratories
- Model Context Protocol: Anthropic
- TypeScript and Node.js communities
