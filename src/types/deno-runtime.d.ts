// @contexto INDICE.md · src/README.md
// Tipos del runtime de Deno y del servidor de ficheros de `@std/http`, para el typecheck del kit.
//
// El `tsconfig.json` del kit mira SOLO el codigo que se publica al navegador (`src/**`, con `lib: DOM` y
// `types: []`): por eso las herramientas que son de Deno (p. ej. `shared/tools/servidor-e2e.ts`, que
// levanta el servidor de los e2e) no tienen tipos de Deno en el typecheck de `tsc`.
//
// Aqui se DECLARAN los tipos que usan esas herramientas. NO es codigo: no cambia el comportamiento de
// nada (el runtime de Deno ya los trae): solo se completa el typecheck del kit (`deno task typecheck`).
//
// Nota: `deno check` (el typecheck de Deno) NO lee este fichero (no esta en el grafo de ningun modulo):
// sus tipos de Deno son los de verdad y no se mezclan con estos.
//
// Solo tipos: el runtime de Deno ya los trae. Aqui NO se cambia el comportamiento de nada.

// El runtime de Deno: lo justo que usan las herramientas del kit.
declare namespace Deno {
  /** Una conexion TCP (la usa el servidor de los e2e para leer el sello por socket crudo). */
  interface Conn {
    readable: ReadableStream<Uint8Array>;
    writable: WritableStream<Uint8Array>;
    /** Lee del socket (null si se cerro). */
    read(p?: Uint8Array): Promise<number | null>;
    /** Cierra la conexion. */
    close(): void;
  }

  /** Opciones de `connect` (host y puerto). */
  interface OpcionesConnect {
    hostname?: string;
    port?: number;
    [clave: string]: unknown;
  }

  /** Opciones de `listen` (puerto y host). */
  interface OpcionesListen {
    port?: number;
    hostname?: string;
    [clave: string]: unknown;
  }

  /** Opciones de `serve` (puerto, host y la senal para apagarlo). */
  interface OpcionesServe {
    port?: number;
    hostname?: string;
    signal?: AbortSignal;
    onListen?: (params: { hostname: string; port: number }) => void;
    [clave: string]: unknown;
  }

  /** El servidor de `serve` (se apaga con la senal y se espera a `finished`). */
  interface ServidorHttp {
    finished: Promise<void>;
    shutdown(): Promise<void>;
  }

  /** Las variables de entorno del proceso. */
  namespace env {
    /** El valor de una variable de entorno (`undefined` si no esta). */
    function get(clave: string): string | undefined;
  }

  /** La ruta real (con los enlaces resueltos) de un fichero o carpeta. */
  function realPath(ruta: string | URL): Promise<string>;

  /** Abre una conexion TCP. */
  function connect(opciones: OpcionesConnect): Promise<Conn>;

  /** Reserva un puerto (se cierra enseguida: solo para comprobar que esta libre). */
  function listen(opciones: OpcionesListen): { close(): void };

  /** Levanta un servidor HTTP. */
  function serve(
    opciones: OpcionesServe,
    manejador: (peticion: Request) => Response | Promise<Response>,
  ): ServidorHttp;
}

// El servidor de ficheros de `@std/http` (lo usa el servidor de los e2e para servir la app).
declare module "@std/http/file-server" {
  /** Las opciones de `serveDir` (la raiz que se sirve). */
  interface OpcionesServeDir {
    fsRoot?: string;
    quiet?: boolean;
    [clave: string]: unknown;
  }

  /** Sirve un fichero (o el indice) de la raiz dada. */
  export function serveDir(peticion: Request, opciones?: OpcionesServeDir): Response | Promise<Response>;
}
