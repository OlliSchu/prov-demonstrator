# PROV Demonstrator

This repository contains the scenario graphs and the provenance competency questions for Oliver Schulz's dissertation at Design Computation, RWTH Aachen University. The scenario follows one damage location through four steps. [SPOT](https://w3id.org/spot), [SPOT-AM](https://w3id.org/spot/am), and [SPOT-SG](https://w3id.org/spot/sg) are used to describe the location. [PROV-O](https://www.w3.org/TR/prov-o/) records who made each spatial statement, when, and from which sources.

The repository compares two provenance patterns with the same scenario:

- **Direct Provenance** (RDF 1.1) gives each revised resource a new IRI. The new version points to the old version with `prov:wasRevisionOf`. Revisions are non-cascading: only the revised resource gets a new IRI. A resource that refers to it keeps its IRI and gets one more link, for example one more `spot:hasAppearance`.
- **Reified Provenance** (RDF 1.2) uses the asserted-current variant. Only the current statements are asserted. Superseded statements stay as triple terms of their reifiers. Reification is lazy: a statement gets a reifier only when a step changes or removes it. The new statement of that step also gets a reifier. A statement without a reifier belongs to the activity that generated its resource.

Run the queries, read the results in the terminal, save them as CSV, and compare the triple counts.

## Scenario

| Step | What changes                                                                  | Direct                                 | Reified                                 |
| ---- | ----------------------------------------------------------------------------- | -------------------------------------- | --------------------------------------- |
| 1    | The surveyor records the damage in Room 1 (SPOT-AM).                          | [Turtle](data/steps/direct/step-1.ttl) | [Turtle](data/steps/reified/step-1.ttl) |
| 2    | The surveyor narrows the location to the rear left of Room 1 (SPOT-AM).       | [Turtle](data/steps/direct/step-2.ttl) | [Turtle](data/steps/reified/step-2.ttl) |
| 3    | The architect places the damage in 3D with a transformation matrix (SPOT-SG). | [Turtle](data/steps/direct/step-3.ttl) | [Turtle](data/steps/reified/step-3.ttl) |
| 4    | The architect finds that the plan was out of date and corrects the matrix.    | [Turtle](data/direct.ttl)              | [Turtle](data/reified.ttl)              |

Each Turtle file is a complete graph after its step. You can open each file in a text editor. The floor plan `ex:plan_1` is a source from step 1. In the final Reified graph, the old SPOT-AM mappings stay as sources of step 3. Only their links to the appearance are removed.

## Run a query

Use Node.js 22 or later. From the repository root, run:

```sh
npm install
npm run query -- data/reified.ttl queries/reified/cq-p1-current.sparql
```

The command loads the graph into an in-memory [Oxigraph](https://github.com/oxigraph/oxigraph) store. It prints the results as a table and writes them to `results/<variant>/<query-name>.csv`. It does not need a server.

| Query | Question                                                                        | Direct                                                                                                                                                                                 | Reified                                                                                                                                                                                    |
| ----- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CQ-P1 | What is the current state of a space and of the resources that describe it?     | [SPARQL](queries/direct/cq-p1-current.sparql) · [CSV](results/direct/cq-p1-current.csv)<br>`npm run query -- data/direct.ttl queries/direct/cq-p1-current.sparql`                      | [SPARQL](queries/reified/cq-p1-current.sparql) · [CSV](results/reified/cq-p1-current.csv)<br>`npm run query -- data/reified.ttl queries/reified/cq-p1-current.sparql`                      |
| CQ-P2 | Which spatial statements changed, when, by whom, and from which value to which? | [SPARQL](queries/direct/cq-p2-revisions.sparql) · [CSV](results/direct/cq-p2-revisions.csv)<br>`npm run query -- data/direct.ttl queries/direct/cq-p2-revisions.sparql`                | [SPARQL](queries/reified/cq-p2-revisions.sparql) · [CSV](results/reified/cq-p2-revisions.csv)<br>`npm run query -- data/reified.ttl queries/reified/cq-p2-revisions.sparql`                |
| CQ-P3 | How was the space spatially described at a given time?                          | [SPARQL](queries/direct/cq-p3-specific-time.sparql) · [CSV](results/direct/cq-p3-specific-time.csv)<br>`npm run query -- data/direct.ttl queries/direct/cq-p3-specific-time.sparql`    | [SPARQL](queries/reified/cq-p3-specific-time.sparql) · [CSV](results/reified/cq-p3-specific-time.csv)<br>`npm run query -- data/reified.ttl queries/reified/cq-p3-specific-time.sparql`    |
| CQ-P4 | Who made a given spatial statement, and on which sources was it based?          | [SPARQL](queries/direct/cq-p4-statement-prov.sparql) · [CSV](results/direct/cq-p4-statement-prov.csv)<br>`npm run query -- data/direct.ttl queries/direct/cq-p4-statement-prov.sparql` | [SPARQL](queries/reified/cq-p4-statement-prov.sparql) · [CSV](results/reified/cq-p4-statement-prov.csv)<br>`npm run query -- data/reified.ttl queries/reified/cq-p4-statement-prov.sparql` |

Pass one Turtle file and one SPARQL file at a time. Use the final graph of the same variant as the query folder. Pass a third argument to choose a different CSV path.

To run all eight queries and save all CSV files in [`results/`](results/), run `npm run results`.

## Triple counts

To count the triples of each step, run:

```sh
npm run counts
```

The command prints this table and writes it to [`results/triple-counts-by-step.csv`](results/triple-counts-by-step.csv):

| Step | Direct +/− | Domain | Prov |   Σ | Reified +/− | Domain | Prov |   Σ |
| ---: | ---------: | -----: | ---: | --: | ----------: | -----: | ---: | --: |
|    1 |  +137 / −0 |    108 |   29 | 137 |   +137 / −0 |    108 |   29 | 137 |
|    2 |   +41 / −0 |    132 |   46 | 178 |    +41 / −4 |    108 |   66 | 174 |
|    3 |   +21 / −0 |    137 |   62 | 199 |    +52 / −7 |    102 |  117 | 219 |
|    4 |   +13 / −0 |    142 |   70 | 212 |    +11 / −1 |    102 |  127 | 229 |

[`queries/triple-counts.sparql`](queries/triple-counts.sparql) defines the provenance layer. A triple is a provenance triple if its predicate is in the PROV-O namespace, if its subject is a reifier, or if its subject is a `prov:Activity` or a `prov:Agent`. All other triples are domain triples. This includes superseded versions in Direct Provenance and the class assertion `a prov:Entity` on domain resources. A triple with a triple term counts as one triple.

## Tests

Run `npm test` to run all tests. The tests do these checks:

- They run the eight competency questions on the final graphs and compare the rows with the expected JSON results in [`queries/`](queries/).
- They make sure that each Direct snapshot keeps all triples of the previous snapshot.
- They make sure that each triple that Reified removes stays as the triple term of one reifier.
- They compare the triple counts with the table above.
- They make sure that the CSV files in [`results/`](results/) are up to date. If you change a query or a graph on purpose, run `npm run results`.

Run `npm run test:cq` to run only the competency questions. If you change a query or a graph on purpose, run `CQ_UPDATE=1 npm run test:cq`. Then read the diff of the expected files before you commit.

## Related publications

- Oraskari, J., Schulz, O., & Beetz, J. (2022). Towards describing version history of BCF data in the Semantic Web. In _Proceedings of the 10th Linked Data in Architecture and Construction Workshop_ (CEUR Workshop Proceedings, Vol. 3213, pp. 87–98). https://ceur-ws.org/Vol-3213/paper08.pdf
- Schulz, O., Oraskari, J., & Beetz, J. (2023). Lessons learned from designing and using bcfOWL. In _Proceedings of the 11th Linked Data in Architecture and Construction Workshop_ (CEUR Workshop Proceedings, Vol. 3633, pp. 23–34). https://ceur-ws.org/Vol-3633/paper2.pdf

## Acknowledgments

The SPOT ontologies were developed during the SPP 100+ Raumlink and Spatio-B-RAG projects, funded by the Deutsche Forschungsgemeinschaft (DFG, German Research Foundation), project numbers 501812634 and 562882930.

## Authors and license

Oliver Schulz developed this repository with the aid of agentic coding tools (Claude). All content is the responsibility of Oliver Schulz, [Design Computation, RWTH Aachen University](https://dc.rwth-aachen.de/).

The code in [`scripts/`](scripts/) and [`tests/`](tests/) is [MIT](LICENSE). The graphs in [`data/`](data/), the queries and expected results in [`queries/`](queries/), and the CSV results in [`results/`](results/) are [CC BY 4.0](LICENSE-DATA).

## Cite as

Schulz, O. (2026). _PROV Demonstrator: Provenance patterns for spatial statements_ (Version 0.1.0) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.24606221

[`CITATION.cff`](CITATION.cff) contains the same metadata in a machine-readable format.
