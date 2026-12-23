---
title: is-cdn-install — referencia de espejos
tags: [iswc-base, skills]
aliases: [reference]
---

<!-- @vendor 2026-10-13T14:13:48.240Z Jeff-Aporta/is-webcomponents@main agents/skills/is-cdn-install/reference.md -->
# is-cdn-install — referencia de espejos

## Orígenes oficiales

```
jsDelivr  https://cdn.jsdelivr.net/gh/Jeff-Aporta/is-webcomponents@<ref>/dist/cdn
Pages     https://jeff-aporta.github.io/is-webcomponents/dist/cdn
```

Fuente de verdad en código: `src/components/_shared/cdn-ref.js` (`MIRRORS`, `resolveRef`, `fallbackBases`).

## Resolución de `<ref>`

1. Preferir SHA de `main` (`GET https://api.github.com/repos/Jeff-Aporta/is-webcomponents/commits/main` → header `Accept: application/vnd.github.sha`).
2. Cachear el SHA en `sessionStorage` (`iswc-wc:cdn-ref`) por sesión.
3. Si la API falla → `@main`.
4. Pages **ignora** el pin: siempre tip desplegado.

## Layout publicado (`dist/cdn/`)

```
dist/cdn/
  core/
    loader.min.mjs
    is-base.min.css
    palettes.min.css
  skills/<name>/SKILL.md    ← skills para agentes
  <categoria>/<name>.min.js|.min.css
```

Íconos: el kit no versiona colecciones completas (4-nov-2026). Los que usa viven en `assets/iconify/<set>/<nombre>.svg` (fuera de `dist/`); una app sirve los suyos con `deno task icons` (su `assets/dl.js`) y `<html data-icons>`. Lo que falte lo resuelve `<iswc-icon>` contra la API de Iconify.

## Skills en CDN

Tras `deno task build`, `skills/**` se copia a `dist/cdn/skills/**`.

Instalar en Cursor / agentes desde el repo:

```bash
npx skills add Jeff-Aporta/is-webcomponents -s is-cdn-install
npx skills add Jeff-Aporta/is-webcomponents -s iswc-base
```

O leer directo el `SKILL.md` por raw/CDN (URLs en el SKILL).

## Contrato de `<iswc-cdn-snippet>`

Atributos relevantes:

| Atributo | Rol |
| --- | --- |
| `tag` | Tag actual (`iswc-button`) |
| `category` | Categoría manifest (`actions`) |
| `base` | Override de CDN (opcional; ignora espejo) |
| `config` | JSON `{ docs: [{ label, url }] }` |

El panel auto-inyectado (`data-auto-cdn`) lo monta `agents/scripts/dev/cdn-panel.js` en `iswc-preview-ready`.

## Content-Type de MD

- `raw.githubusercontent.com` → `text/plain` (se ve en el navegador).
- jsDelivr / Pages → suelen forzar descarga como markdown.
- Para **fetch por agentes** cualquiera sirve; para **abrir en pestaña** preferir raw.
