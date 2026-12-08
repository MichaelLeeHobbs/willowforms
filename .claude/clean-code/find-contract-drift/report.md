# Contract drift audit: willow-forms

**No drift found, for the second run running.** The 15 groups of duplicated shapes are the same 15 families as last time. Three cells the tool could not resolve were refuted by the compiler, and every rename candidate was judged not a rename. The run passed its checks and all seven canaries.

Settled-decision check (R12): the last run's decision list was empty and there is no `settled.jsonl`, so nothing is open or unrecorded.

```
Contract drift audit: willow-forms  commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434  2026-12-08
Catalog: .claude/clean-code/find-contract-drift/   Work folder: outside the repo (session scratchpad)
Routed: none (no spec versions, generated clients, protobuf or GraphQL). test/docs.test.ts pins the field names of every interface in docs/spec; it does not cover type aliases, prop tables, docs/ARCHITECTURE.md, or any field's type or optionality
Coverage: 1.0000 over 114 files (0 adjusted: none)   PASS
Shapes: 113 (client 67, server 1, shared 29, spec 16; hand 113)   Excluded: 37 (derived 1, mixed_union 1, not_a_shape 1, tests 34)   Unparsed: none
Groups: 15; judged 4, reused 0, cut by cap 0
Cells: 0 breaking, 0 disagree, 3 unresolved, 0 latent, 0 loose
Unresolved causes: local: 3 cells, all refuted by a type check; no fix needed
Evidence: 0 confirmed, 3 refuted, 0 blocked (sample 0, documented-default 0)
Spend: $3.73 of $6.00 cap (estimated from tokens)
Canaries: 7 of 7 as expected   PASS
Network off during proof: no (the platform cannot switch it off for one process; the harness opened no socket: Hono's app.request runs in process)
Since last run: 0 verdicts reused, 0 accepts reopened
```

How the run was set up, and its limits:

- **Independence.** Config extraction ran in two fresh workers on a cheaper model, and calibration and judging in fresh workers on the most capable model. The proof harness ran in the coordinator's own context, not a fresh one.
- **Reuse was 0 of 4.** Reuse matches `path:line:name`, and every judged group's members moved by at least one line (`NodeRendererProps` 64 to 69 and 59 to 63, `DesignerProps` 46 to 50 and 29 to 28, `DesignerApi` 97 to 101, `Snapshot` 84 to 86, core `ValidationRule` 121 to 80). The source hashes of `Snapshot` (both), `ValidationRule` (both) and the spec `NodeRendererProps` are unchanged, so their verdicts would have carried over under a line-independent key.
- **What is a spec shape:** the TypeScript fences in tracked Markdown files outside `.claude/`, and the two `| Prop | Type | Required |` tables in `docs/spec/12-api.md` (own count pattern `^\|\s*Prop\s*\|\s*Type\s*\|\s*Required\s*\|`). In Markdown files the TypeScript count patterns run only on fence lines. Prose and other tables are not parsed.
- **Unions:** a union of object types is one shape, and a field is required when every variant requires it. A union holding every JSON kind (`JsonValue`) maps to `any`; `ReactNode` and a union of a string with an object (`string | PropValue`) stay `unknown`, which is where the three unresolved cells come from.
- **Exclusions differ from last run's counts** (derived 8 and tests 27 then, derived 1 and tests 34 now) because this run counts every candidate inside a test file as `tests` before any other reason, and treats aliases of maps or enums (`Partial<Record<...>>`, `Readonly<Record<...>>`, `Exclude<Device, 'any'>`) as not shapes rather than as derived shapes. The one derived shape is `NumericRule` (`Extract<ValidationRule, ...>`, `packages/designer/src/panels/Rules.tsx:300`).
- **Parser fixes during the run.** The first canary pass gave canary 4 an extra `TYPE` UNRESOLVED cell because the parser did not substitute a generic alias's arguments (`Nullable<string>`). The parser now substitutes them, and resolves indexed access on a named shape (`FieldSchema['type']`), which turned `ComponentDef.dataType` from `unknown` into the same enum on both sides and removed a fourth unresolved cell. Both passes were rerun; the canary expectations were written before the first pass and did not change.
- **Wire:** one HTTP producer, the demo server. Two bindings to a declared shape (`GET /api/forms/{}` produces and `PUT /api/forms/{}` consumes core's `FormDocument`), with no hand-written client copy, so no group is directional. The other routes send inline objects or `FormData`, a map alias.
- **Config:** one stated row, `unknown_enum` `fail` for `path:packages/core/src/tree.ts` (`tree.ts:724`, `loadDocument` refuses a value outside its list). No serializer naming, inclusion, unknown-property or date setting is stated anywhere, so every field's wire name is its declared name with note `naming_unknown`.
- **Judge words:** `NOT_A_DIFFERENCE` and `NOT_RENAME` are this run's additions to the brief, as last run. Calibration (two `SAME_CONTRACT` pairs, one `PROJECTION`, one `DIFFERENT` entity, and one `NOT_A_DIFFERENCE` cell) ran twice with fresh judges; both runs matched the settled answers on the first try.
- **Canaries:** planted in the work folder under `apps/demo-server/src/` and `apps/playground/src/`, run in a separate pass with the real rows so none touched the real groups or counts. Consumers have no validator library, so the evidence basis is `typecheck` against the producer's output through the installed Hono `c.json`. The judge gave canary 4 (a hand copy of `FormDocument`) the member verdict `DIFFERENT` (`layer`) while judging its cell REAL, as expected; the expectation did not name a member verdict.

## Decision list

None. No cell is REAL.

## Top findings

No BREAKING or DISAGREE cell. The judged groups:

```
G0008  DesignerProps   anchor docs/spec/12-api.md:50   Designer.tsx:28 SAME_CONTRACT; store.ts:101 DesignerApi DIFFERENT (entity)
  initialDocument / document   rename candidate   NOT_RENAME (12-api.md:52, store.ts:102)
  nonce / selectedKey          rename candidate   NOT_RENAME (12-api.md:59, store.ts:103)
G0011  NodeRendererProps   anchor docs/spec/02-kit-contract.md:69   renderer index.tsx:63 SAME_CONTRACT
  children   ReactNode on both sides   TYPE UNRESOLVED   REFUTED typecheck
G0014  Snapshot   Canvas.tsx:86 and Tree.tsx:33   DIFFERENT (entity): one holds drop candidates, the other tree rows
  candidates / rows   rename candidate   NOT_RENAME
G0015  ValidationRule   anchor docs/spec/08-validation.md:47   core types.ts:80 SAME_CONTRACT
  message   string | PropValue on both sides   TYPE UNRESOLVED   REFUTED typecheck
  value     number, or string for pattern, on both sides   TYPE UNRESOLVED   REFUTED typecheck
```

Not judged because the diff has no cell: G0001 to G0007, G0009, G0010, G0012, G0013 (Condition, FormDocument, Effect, ActionRef, CodeAction, ComponentDef, ComponentNode, EvalOptions, FormRendererProps, Operand, PropValue). The diff printed no cell and no rename for them.

## Findings 11 to 40

None.

## Since the last run (4ef2525)

- Same 15 families. New since last run: the `nonce` / `selectedKey` rename candidate in G0008, judged not a rename.
- `ComponentDef.dataType` (`FieldSchema['type']`) now resolves on both sides and agrees.

## Prevention drafts

- **Unions still have no guard.** `test/docs.test.ts:221` pins the interfaces a spec page declares by field name only. The spec's type aliases (`Condition`, `Operand`, `PropValue` in three doc copies, `Effect`, `ValidationRule`) and the two prop tables could drift unnoticed; they agree today, as this run's type check shows for `ValidationRule`. A guard would compile each spec fence and assert each declaration is assignable to and from the exported type, as the proof harness did.
- **Fewer copies:** `PropValue` is still written out four times (`docs/ARCHITECTURE.md:73`, `docs/spec/01-document-model.md:251`, `docs/spec/07-bindings.md:12`, `packages/core/src/types.ts:7`). Linking the `ARCHITECTURE.md` and `07-bindings.md` copies to spec 01 leaves one doc copy to keep true.

## Appendix

`verdicts.jsonl`: the four judged groups with member and cell verdicts and evidence. `configs.jsonl`: the one stated config row. LATENT and LOOSE counts per group: 0. Accepts reopened: none (no `accepted.jsonl`).
