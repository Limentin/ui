# Limentin console

A web console for [Limentin](https://github.com/Limentin/engine), over its config API: virtual servers, pools, live traffic, certificates, all settings, the config as text, and the history.

It is a folder of plain files. It has no server of its own, keeps nothing, and can do only what the config API lets this person do.

## On your computer

```bash
limentin console
```

This opens the console for the gateway on this computer, and prints an address with a key in it. Only who sees that address can use it, until you press Ctrl-C.

## For a team

The gateway serves the console itself, next to its config API. Each person gets a key and a role, or signs in with your identity provider. See [the console](https://github.com/Limentin/engine/blob/main/guide/console-and-api.md#the-console) for the config.

## To work on it

You need Node 22 and pnpm.

```bash
pnpm install
LIMENTIN_SOCKET=/tmp/limentin.sock pnpm dev    # at http://localhost:18498, for the gateway with this socket
./check.sh                                     # everything that CI runs
```

## Licence

[Apache 2.0](LICENSE)
