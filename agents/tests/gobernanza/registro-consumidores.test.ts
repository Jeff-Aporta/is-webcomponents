// @contexto INDICE.md · agents/tests/README.md
/**
 * registro-consumidores.test.ts — el REGISTRO del kit vigila los pines de todo el ecosistema
 * (agents/specs/ecosistema/spec.md S-E10).
 *
 * El QUÉ que se exige:
 *   C1 todo plugin del registro (`agents/scripts/plugins.json`) dice de dónde viene y con qué pin:
 *      repo `dueno/nombre`, rama, prefijo con guion final y SHA de 40 hex (nunca `main`);
 *   C2 todo consumidor declara a quién pinnea (`kit` o el `app` de un plugin del registro), en qué
 *      archivo vive ese pin y con qué comando se sube;
 *   C3 si el checkout del consumidor está a mano, ese archivo existe y su pin es un SHA de 40 hex
 *      del repo que pinnea (nunca una rama, ni un SHA corto);
 *   C4 el `PIN` del kit no es huérfano: es un SHA de 40 hex que existe en este repo;
 *   C5 ningún tag está en dos plugins (un tag trae un solo plugin).
 *
 * Sin red y sin checkout: se comprueba lo que se puede (C1, C2, C4, C5) y lo demás se avisa.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { coleccionPruebas } from '../../../src/vendor-distributions/shared/testing/pruebas.ts';

const { test, lista } = coleccionPruebas({ categoria: 'how' });

const RAIZ = join(import.meta.dirname ?? '.', '..', '..', '..');
const SHA40 = /^[0-9a-f]{40}$/;

/** La raiz del estudio (donde viven los repos hermanos): el abuelo del kit. */
const ESTUDIO = process.env['RAIZ_ESTUDIO'] || dirname(dirname(RAIZ));

/** Donde puede estar el checkout de cada repo, RELATIVO a la raiz del estudio. */
const CHECKOUTS: Record<string, string> = {
  'Jeff-Aporta/is-webcomponents': '',
  'Jeff-Aporta/muestralo-crm': 'projs/crm',
  'Jeff-Aporta/muestralo-cli': 'transversales/muestralo-v2',
  'Jeff-Aporta/muestralo-api': 'transversales/muestralo-api',
  'Jeff-Aporta/muestralo-wpp': 'transversales/whatsapp-bot',
  'Jeff-Aporta/muestralo-tg': 'transversales/muestralo-tg',
  'Jeff-Aporta/iswc-diagrams': 'transversales/iswc-diagrams',
  'Jeff-Aporta/iswc-datos': 'transversales/iswc-datos',
  'Jeff-Aporta/iswc-medios': 'transversales/iswc-medios',
};

type Plugin = { app: string; repo: string; rama: string; prefijo: string; sha?: string; tags?: string[]; privado?: boolean };
type Consumidor = { repo: string; archivo: string; pinea: string; comando: string };
type Registro = { kit: { repo: string; rama: string }; plugins: Plugin[]; consumidores: Consumidor[] };

const registro = (): Registro => JSON.parse(readFileSync(join(RAIZ, 'agents', 'scripts', 'plugins.json'), 'utf8'));

test('gobernanza/registro-consumidores: C1 todo plugin dice de donde viene y con que pin', () => {
  const r = registro();
  assert.ok(r.plugins.length, 'el registro tiene plugins');
  for (const p of r.plugins) {
    assert.match(p.repo, /^[\w.-]+\/[\w.-]+$/, `${p.app}: el repo es dueno/nombre`);
    assert.equal(typeof p.rama, 'string', `${p.app}: declara la rama`);
    assert.match(p.prefijo, /^[a-z][a-z0-9]*-$/, `${p.app}: el prefijo termina en guion`);
    assert.ok(p.sha && SHA40.test(p.sha), `${p.app}: el pin es un SHA de 40 hex (nunca una rama)`);
    assert.ok(Array.isArray(p.tags) && p.tags.length > 0, `${p.app}: declara los tags que trae`);
  }
});

test('gobernanza/registro-consumidores: C2 cada consumidor dice a quien pinnea, donde y con que', () => {
  const r = registro();
  const apps = new Set(r.plugins.map((p) => p.app));
  for (const c of r.consumidores) {
    assert.match(c.repo, /^[\w.-]+\/[\w.-]+$/, `consumidor ${c.repo}: el repo es dueno/nombre`);
    assert.ok(c.archivo && !c.archivo.startsWith('/'), `consumidor ${c.repo}: el archivo es una ruta relativa`);
    assert.ok(c.pinea === 'kit' || apps.has(c.pinea), `consumidor ${c.repo}: «${c.pinea}» no es el kit ni un plugin del registro`);
    assert.match(c.comando, /pin|sha/i, `consumidor ${c.repo}: el comando dice como subir el pin`);
  }
});

test('gobernanza/registro-consumidores: C3 el pin del consumidor es un SHA de 40 hex (si el checkout esta a mano)', () => {
  const r = registro();
  for (const c of r.consumidores) {
    const rel = CHECKOUTS[c.repo];
    if (rel === undefined) continue;
    const raiz = rel ? join(ESTUDIO, rel) : RAIZ;
    if (!existsSync(raiz)) continue;
    const archivo = join(raiz, c.archivo);
    assert.ok(existsSync(archivo), `consumidor ${c.repo}: no existe ${c.archivo} en el checkout`);
    const texto = readFileSync(archivo, 'utf8');
    const destino = c.pinea === 'kit' ? r.kit.repo : r.plugins.find((p) => p.app === c.pinea)!.repo;
    const nombre = destino.split('/')[1]!;
    const esc = nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // El pin se lee como `<repo>@<sha>` o como `<repo>` ... `<sha>` (la forma que lee `deno task shas`).
    const m = texto.match(new RegExp(`${esc}@([0-9a-zA-Z._-]+)`)) ??
      texto.match(new RegExp(`${esc}[\\s\\S]{0,120}?([0-9a-f]{40})`));
    assert.ok(m, `consumidor ${c.repo}: ${c.archivo} no pinea a ${nombre}`);
    assert.match(m![1]!, SHA40, `consumidor ${c.repo}: el pin de ${nombre} es un SHA de 40 hex (nunca una rama ni un SHA corto)`);
    if (c.pinea !== 'kit') {
      const delRegistro = r.plugins.find((p) => p.app === c.pinea)!.sha;
      assert.equal(m![1]!, delRegistro, `consumidor ${c.repo}: el pin de ${nombre} es el del registro`);
    }
  }
});

test('gobernanza/registro-consumidores: C4 el PIN del kit no es huerfano', () => {
  const pin = readFileSync(join(RAIZ, 'PIN'), 'utf8').trim();
  assert.match(pin, SHA40, 'el PIN del kit es un SHA de 40 hex');
  const tipo = execFileSync('git', ['-C', RAIZ, 'cat-file', '-t', pin], { encoding: 'utf8' }).trim();
  assert.equal(tipo, 'commit', 'el SHA del PIN existe en el repo del kit');
});

test('gobernanza/registro-consumidores: C5 ningun tag esta en dos plugins', () => {
  const duenno = new Map<string, string>();
  for (const p of registro().plugins) {
    for (const t of p.tags ?? []) {
      const antes = duenno.get(t);
      assert.ok(!antes, `el tag ${t} lo traen dos plugins (${antes} y ${p.app})`);
      duenno.set(t, p.app);
    }
  }
});

export default lista();
