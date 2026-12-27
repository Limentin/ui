# Console: Claude instructions

The web console of Limentin: React and TypeScript, built to plain files by Vite. It talks only to the config API of the gateway, under `./api`.

## Commands

```bash
pnpm vitest run src/lib/diff.test.ts       # while you work: the narrowest test
LIMENTIN_SOCKET=/tmp/limentin.sock pnpm dev
./check.sh                                 # once, before you push: CI runs the same
```

The browser tests in `e2e/` need the program of the engine: `../engine/target/*/limentin`, or its path in `LIMENTIN`. They run a real gateway.

## Where things are

| Folder                          | Holds                                                                                    |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| `src/api/`                      | Every request to the config API. `client.ts` knows the key                               |
| `src/types/`                    | What the API says. Words with a meaning are enums                                        |
| `src/lib/`                      | Decisions without React: rates, differences, forms from the schema. Each with a test     |
| `src/hooks/`                    | The status that is asked every 2 seconds, who this is, how to change something           |
| `src/components/ui/`            | Plain parts in the manner of shadcn/ui. Only they use `<button>`, `<input>` and the like |
| `src/components/`, `src/pages/` | The rest                                                                                 |
| `src/messages/en.json`          | All texts. A key that doesn't exist is a type error                                      |

## Rules

- **The gateway decides.** The console never checks a config itself: it asks with `?try`. Forms are made from `GET /schema`, so a new option of the gateway needs no change here.
- **Nothing counts before somebody has seen what changes.** Edits of the config show the difference first. What takes something away asks first.
- **Roles hide buttons, they protect nothing.** The API refuses what isn't allowed.
- **The key** stays in `sessionStorage`. It never goes into an address that is sent, a log or an error.
- No text in components, no colour outside `src/index.css`, no inline style except for places that are only known while it runs.
- Every page shows that it loads, that it failed and that there is nothing, with `QueryState` and `Empty`.
- Charts: one axis, colours in their fixed order, a table for those who can't use the picture. A state is always an icon with a word, never a colour alone.
- Named exports. Files in kebab-case. Tests next to the code.
- The page must work with the policy that the gateway sends: nothing from other places, no script in the page.
