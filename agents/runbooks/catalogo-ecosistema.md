---
title: catálogo del ecosistema — regenerar, subir pines, auditar y reparar el vigilante
tags: [iswc-base, runbooks, catalogo, vigilante]
aliases: [catalogo-ecosistema]
---

# Catálogo del ecosistema: operarlo sin investigar

El catálogo vivo (`agents/skills/iswc-base/references/ecosistema.json` + `ecosistema.md`) lista todos los componentes del ecosistema
con su SHA fijado. Lo genera `agents/scripts/catalogo-ecosistema.ts`; lo mantiene al HEAD el vigilante
`agents/scripts/vigilante-plugins.ts`, que el receptor `dsh-gh-pull` del VPS corre en cada push a main de un plugin.
**No edites a mano** el bloque `catalogo-ecosistema:inicio…fin` ni `references/ecosistema.*`.

Reglas: un comando por paso; si la verificación no coincide, aplica la remediación; si no hay remediación o no funciona, **PARA y reporta**.
Todos los comandos se corren dentro de un worktree del kit (nunca en el checkout compartido).

## Rutas

| Qué | PC | VPS |
|---|---|---|
| Kit (repo `iswc-base`, carpeta `base/<repo-del-kit>` dentro de `iswc-full`) | `<raiz-local>/transversales/iswc-full/base/<repo-del-kit>` | `/root/work/transversales/iswc-full/base/<repo-del-kit>` |
| Clon dedicado del vigilante (solo lo toca el receptor) | no existe | `/root/dsh-agentes-trabajo/vigilante-catalogo` |
| Log del vigilante | no existe | `/root/dsh-agentes-trabajo/vigilante-catalogo.log` |
| Log del receptor | no existe | `/root/dsh-agentes-trabajo/gh-pull.log` |
| Receptor instalado | no existe | `/usr/local/bin/dsh-gh-pull` (fuente: `dsh-agentes/despliegue/vps/dsh-gh-pull`) |
| Plan | — | `/root/dsh-agentes-trabajo/planes/PLAN-CATALOGO-ECOSISTEMA.md` |

## Pasos

0. Worktree: `git -C <kit> fetch origin && git -C <kit> worktree add <ruta>/wt/catalogo -b dsh/catalogo origin/main`.
   Verificar: `git -C <ruta>/wt/catalogo log --oneline -1` muestra el HEAD de origin/main. Si falla: PARAR.
1. Verificar el catálogo: `deno task catalogo:verificar`.
   Esperado: `catálogo del ecosistema al día`. Si dice que falta o sobra algo: paso 2.
2. Regenerar: `deno task catalogo:ecosistema`. Repite el paso 1: debe salir al día. Si sigue rojo: PARAR (copia la salida).
3. Subir los pines al HEAD (local, no hace push): `deno task pin-update`.
   Esperado: líneas `=` (ya fijado) o `↑ repo: sha → sha` y al final `registro y catálogo al día`.
   Si una línea sale `! … no se pudo leer el HEAD de main`: es lectura de GitHub (`gh auth status` debe decir Logged in como Jeff-Aporta); repite una vez; si persiste, PARAR.
   Para publicar el cambio: commit con el mensaje `chore(pines): <repo> <sha> al HEAD y catálogo del ecosistema regenerado [vigilante-plugins]` y push a main (el receptor ignora los avisos del propio kit: no hay bucle).
4. Auditar apps con plugin: `deno task plugins:auditar`.
   Esperado: `todas las apps con plugin.json están en el registro`. Si lista una app: `deno task pin-update` la registra (paso 3).
5. Guardián (E1..E7): `deno task build` y luego `deno task test --solo=catalogo-ecosistema`.
   Esperado: `rojos=0`. Sin el build previo sale un rojo falso de carga (`.tmp-scss/src/styles/is-base.css`: ver `gate-verde-build-staging.md`).
   Con red (E7): `ISWC_GUARDIAN_RED=1 deno task test --solo=catalogo-ecosistema`.
   Tras la prueba: `git checkout . && git clean -fdq -e node_modules` (el build ensucia el worktree).
6. Revisar el vigilante (VPS): `tail -20 /root/dsh-agentes-trabajo/vigilante-catalogo.log`.
   Esperado: `subido: chore(pines): …` o `registro y catálogo al día`. Un error se repite en el log: PARAR con las 20 líneas.
7. Revisar el receptor (VPS): `tail -20 /root/dsh-agentes-trabajo/gh-pull.log`.
   Esperado: tras cada `push <app>` un `sync hecho` y `vigilante de plugins ok (<app>)`. Después de un commit `[vigilante-plugins]`, un `push` del propio kit NO debe provocar otro commit del vigilante. Si lo hace (bucle): PARAR.
8. Reinstalar el receptor (solo si cambió su fuente): `cp /usr/local/bin/dsh-gh-pull /usr/local/bin/dsh-gh-pull.antes-<fecha>` y después
   `install -m 755 <dsh-agentes>/despliegue/vps/dsh-gh-pull /usr/local/bin/dsh-gh-pull`.
   Verificar: `bash -n /usr/local/bin/dsh-gh-pull` sin salida. Si falla: `cp /usr/local/bin/dsh-gh-pull.antes-<fecha> /usr/local/bin/dsh-gh-pull` y PARAR.
9. Cerrar: `git worktree remove <ruta>/wt/catalogo` y borrar la rama `dsh/catalogo` (local y remota si se subió).

## Plantilla de informe

```
catalogo-ecosistema: <fecha>
paso 1 verificar: <salida exacta>
paso 3 pin-update: <líneas ↑ / ! >
paso 4 auditar: <salida exacta>
paso 5 guardián: total=<n> rojos=<n>
paso 6/7 logs: <última línea relevante de cada uno>
estado: OK | PARADO en el paso <n>: <motivo>
```
