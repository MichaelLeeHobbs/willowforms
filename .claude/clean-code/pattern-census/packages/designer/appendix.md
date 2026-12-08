# Pattern census appendix: packages/designer

Commit 56c96fcc6831eda08b7a3f9764a464f2d1e2a434, definitions 7f6a9afaed2f1823ca9e7793bc06adbb21c40fe99b6c1540cd574bdc94c98f5c. Counts from `census` (families), `owners`, `close` (conduits) and `audit`.

## Families

Every family's owner is history: Michael Hobbs, 100% of its sites. No path has a CODEOWNERS rule.

| Job | Family | Sites |
|---|---|---|
| announce | `handler:useAnnouncement>useAnnouncement` | 36 |
| announce | `handler:alert-state>alert-state` | 33 |
| announce | `other:useAnnouncement>useAnnouncement` | 14 |
| announce | `render:alert-state>alert-state` | 6 |
| announce | `other:alert-state>alert-state` | 4 |
| announce | `effect:useAnnouncement>useAnnouncement` | 1 |
| announce | `render:useAnnouncement>useAnnouncement` | 1 |
| clipboard | `other:copyText>copyText` | 2 |
| docload | `effect:validateDocument>validateDocument` | 1 |
| docload | `handler:loadDocument>loadDocument` | 1 |
| log | `effect:console.warn>console.warn` | 1 |
| safeurl | `render:safeDeclarations>safeDeclarations` | 2 |
| safeurl | `handler:safeDeclarations>safeDeclarations` | 1 |
| safeurl | `handler:safeImageSource>safeImageSource` | 1 |
| safeurl | `other:safeDeclarations>safeDeclarations` | 1 |
| safeurl | `other:safeImageSource>safeImageSource` | 1 |
| safeurl | `render:safeImageSource>safeImageSource` | 1 |

The `render:alert-state` sites reset a field's error while rendering, when the value it edits changed underneath it (for example `ActionFields.tsx:384`).

## Conduits

- `packages/designer/src/panels/DocumentDialog.tsx#DialogBody.refuse`, announce, terminal `alert-state`, declared by this run (no gate), 4 uses. It sets the error list and re-keys it so an unchanged list is read again (`docs/accessibility.md:94`). `close` found no wrapper of its own.

## Escapes

Round 1 (5 files): `FriendlyStyle.tsx`, `ImageSource.tsx`, `StyleTab.tsx`, `DocumentDialog.tsx` (hit) and `Rules.tsx` (no hit), all announce. Fixed: `StyleTab.tsx` `DeclarationField.setRefused` became an `alert-state` sink; `DocumentDialog.tsx` `refuse` became the conduit above.

Round 2 (4 files, the census input), all announce, all a `role="alert"` element whose text is computed during render:
- `packages/designer/src/panels/FriendlyStyle.tsx:326` and `:400` (size and colour drafts);
- `packages/designer/src/panels/ImageSource.tsx:156` (`problem`, partly computed from `failed` and the value; its `setFailed` calls choose the text);
- `packages/designer/src/panels/StyleTab.tsx:273` (the raw CSS hint turns into an alert);
- `packages/designer/src/panels/Rules.tsx:441` (`patternProblem`).

Reader reports ruled not to be misses: the hook's own body (`announce.ts:20`) and `copyText`'s body (`clipboard.ts:16`, opaque); live-region elements whose text comes from a setter already counted; `drag.ts:161`, which rethrows an error rather than logging it; `FriendlyStyle.tsx:32` and `:356`, style probes on a detached element; `JSON.parse` before `loadDocument` in `DocumentDialog.tsx:87`; callers of helpers whose own setter calls are already sites.

## Audit disagreements and rulings

Round 1, 101 sampled, 10 disagreements, 2 upheld:
- `Canvas.tsx:284` and `:299`: worker (`handler`). `onEffects` and `onActionError` reach `FormRenderer` through a spread of shorthand properties at `Canvas.tsx:447`; the scanner now reads that as an event binding.
- `FriendlyStyle.tsx:41` and `:357`, `ImageSource.tsx:48` and `:121`, `StyleTab.tsx:132`, `store.ts:394`: scanner. The reader wrote a job name where a marker belongs.
- `Tree.tsx:206`: scanner (`handler`). `onRowKeyDown` is passed by name to `TreeItem`'s `onRowKeyDown` prop.
- One canary: scanner; the reader could not open the canary file.

Round 2, 104 sampled (6 of them canaries), 9 disagreements, 0 upheld: the eight above that still apply, carried with their rulings, and `Tree.tsx:230`, ruled for the scanner for the same reason as `Tree.tsx:206`.

## Unresolved hits

None: every call the scan met resolved, or matched no job's net.
