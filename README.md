# Taller de Plantillas Craftland + Item ID Catalog

Herramienta con dos módulos:

1. **Taller de Plantillas** — crear/editar plantillas de Script y HUD, editar mapas `.zip` de Craftland.
2. **Item ID Catalog** — buscador de más de **34.000 items** de Free Fire (IDs, nombres, rarezas, tipos).

> **Aviso:** Proyecto **no oficial**. No afiliado a Garena / Craftland.  
> Los archivos generados pueden corromperse. **Haz siempre copia de seguridad**.  
> Uso bajo tu propia responsabilidad.

---

## Páginas

| Archivo | Qué es |
|---------|--------|
| `index.html` | Taller de plantillas (Script, HUD, mapas) |
| `items.html` | Catálogo de Item IDs (busca por nombre, ID, rareza, tipo) |

---

## Novedades de esta versión

- **Menú categorizado**: Info · Plantillas · Mapa · Herramientas
- **Temas visuales** (botón 🎨):
  - **Vampiro** (default): negro + rojo sangre oscuro
  - Clásico teal, Medianoche, Esmeralda, Claro
- **Catálogo de Item IDs** con 34k+ entradas, filtros y detalle
- Biblioteca personal, snippets, atajos (versiones anteriores)

---

## Descargar IDs del catálogo como plantillas

En `items.html` hay dos botones que trabajan con la **categoría abierta** (filtros/búsqueda actuales):

- **Descargar ZIP - Actuales**: los items de la página que estás viendo.
- **Descargar ZIP - Todos**: todos los items de la categoría (todas las páginas).

Al pulsarlos eliges el formato:

1. **HUD inyectado**: una imagen por ID con `sprite=*ID`, sin script.
2. **HUD con script**: imágenes + script (`IDs`, `Poner Sprite`, al iniciar) que pone los sprites.
3. **Script**: solo la Fn `IDs` en plantillas `IDs`, `IDs2`, `IDs3`… (150 IDs cada una), todas dentro de un solo `.zip`.

Cada plantilla/HUD lleva como máximo 150 IDs; si hay más se crean varios dentro del mismo `.zip`.

---

## Cómo usarlo

### Local
1. Descarga el repositorio / ZIP.
2. Para el **Taller**: abre `index.html` en el navegador.
3. Para el **Catálogo de Items**: necesita cargar el JSON.  
   - En GitHub Pages funciona solo.  
   - En local, sirve la carpeta con un servidor mínimo:
   ```bash
   npx serve .
   # o: python3 -m http.server 8080
   ```
   Luego entra a `http://localhost:3000/items.html` (o el puerto que use).

### GitHub Pages
Activa Pages en `main` / root. Tendrás:
- `https://TU_USUARIO.github.io/REPO/`
- `https://TU_USUARIO.github.io/REPO/items.html`

---

## Estructura

```
craftland-template-workshop/
├── index.html              # Taller
├── items.html              # Catálogo Item IDs
├── css/styles.css          # Estilos + temas
├── js/
│   ├── core.js             # Núcleo: zip, compilador, HUD (compartido por Taller y Catálogo)
│   ├── app.js              # Interfaz del Taller
│   ├── items-export.js     # Exportador de IDs del catálogo a plantillas .zip
│   ├── i18n.js
│   └── enhancements.js
├── data/
│   └── AllItemID.json      # ~34k items
├── LICENSE
├── .gitignore
└── README.md
```

---

## Atajos (Taller)

| Atajo | Acción |
|-------|--------|
| `Ctrl+S` | Aplicar al mapa |
| `Ctrl+Shift+H` | Buscar y reemplazar |
| `Ctrl+Shift+B` | Biblioteca / snippets |
| `Ctrl+Shift+/` | Ayuda de atajos |

---

## Licencia

MIT — ver [LICENSE](LICENSE).

Proyecto comunitario. No oficial.


## Biblioteca del creador

La pestaña **Biblioteca** es de solo lectura. Muestra los ZIP publicados en:

- `data/Worlds/` — Mapas.
- `data/HudTemplate/` — HUDs.
- `data/BlockTemplate/` — Scripts / plantillas de bloques.

En GitHub Pages, la página detecta automáticamente los archivos `.zip` de esas carpetas mediante la API pública de GitHub. Para ejecución local o repositorios que no se publiquen en `usuario.github.io`, agrega los nombres de los ZIP en `data/creator-library.json`, usando las claves `worlds`, `huds` y `scripts`.

**Portadas:** los mapas usan la imagen PNG incrustada en `SceneReview_1.bytes`; los HUDs y scripts usan `Cover.bytes`. La biblioteca solo extrae la imagen para mostrarla: no modifica los ZIP originales.

## Editor visual de HUD (pantalla completa)

En las pestañas **HUD** (plantilla) y **Editar HUD** (mapa), en «Interfaz (widgets)», pulsa **🖼 Editor visual (pantalla completa)**.
Pide pantalla completa y orientación horizontal (en móvil gira el teléfono).

- **Arrastrar** un widget lo mueve; las barras laterales cambian ancho o alto, la esquina ⤡ escala, ↻ rota, ❐ duplica y ✕ borra.
- **Jerarquía** (izquierda): toca para seleccionar, 👁 oculta en el editor, mantén pulsado y arrastra para cambiar la capa o meter un widget dentro de un contenedor.
- **Ajustes de propiedad** (derecha): sprite, color, transparencia, texto, fuente, alineación y X / Y / W / H / ∠ con botones − / +. Muestra la ruta que usas en `on press("Box/...")`.
- Abajo: añadir texto, imagen, botón o contenedor; deshacer / rehacer; «Capa de fondo»; zoom (rueda, pellizco o botones).
- Los cambios se guardan solos en el texto de widgets. Un widget con datos originales del juego (`raw=`) se reconstruye con valores estándar si lo editas.
- Los sprites del juego no se pueden dibujar aquí: se ven como rectángulos de color con el nombre del sprite.
- La rotación (`rot=` en el texto) está sin verificar en el juego: se guarda como ángulo en Z. Prueba con un HUD pequeño antes de usarla en un mapa grande.

## Reglas del lenguaje que añade esta versión

- Eventos: `OnAttacked`, `OnPlayerJump`, `OnPlayerJumpStop`, `OnPlayerHandHeld`, `OnPlayerMove`; funciones `Vector2Angle`, `Vector2Normalize`, `Vector2Magnitude`.
- Script Cliente (declare 12): no admite `foreach` ni `GetEntityOwner`; el editor lo avisa como error.
- Fn global: se llama desde otro script con `extern fn Nombre(...) id "FC_..."` (el id es el de la Fn en el Script Global).

## Editor de bloques (pantalla completa)
Botón «🧩 Bloques (pantalla completa)» en las pestañas de Script (plantilla, HUD y scripts del mapa). Trabaja sobre el código: texto → bloques → texto (`js/blocks-ast.js` convierte y conserva los comentarios `#`; `js/blocks.js` es la interfaz).
- Paleta izquierda con categorías EVENTO / ACCIÓN / JUEGO / DATOS / LÓGICA / VAR / FUNC, buscador y 📌 para fijarla. Arrastra bloques al lienzo; los valores van en las ranuras ＋ (o toca ＋ para elegir).
- Arrastrar un bloque mueve también los de abajo. Suelta sobre la paleta para borrar. Tocar un bloque: duplicar, desactivar, subir/bajar, borrar.
- Selector de tipo de script (Global, Equipo, Jugador, Script HUD…) y alternar Script de bloque / Script de cliente (arriba a la derecha).
- Deshacer/rehacer, Registro de salida (errores del compilador con salto al bloque), Más → Ver/editar código, Copiar código, Ordenar bloques.

### Editor de bloques: novedades
- Los bloques encajan con muescas sutiles; Si / Bucles / Eventos / Funciones tienen un riel grueso en forma de C. Las funciones con retorno muestran «Valor de retorno» al pie.
- Se puede soltar cualquier bloque en cualquier parte del lienzo. Los bloques sueltos se guardan al final del script como comentarios `#~` (el juego los ignora).
- Al tocar un hueco ＋ el panel izquierdo muestra solo lo compatible. El hueco «Entidad» solo acepta entidades o variables «Cualquier tipo».
- Paneles VAR y FUNC con pestañas ACTUAL / GLOBAL, «CREAR VARIABLE» y «CREAR FUNCIÓN» (al crear una función aparece su bloque de llamada). Arrastra el rombo ◆ de una variable para obtener su bloque de uso. El botón «X=» de una variable temporal crea el bloque que cambia su valor.
- Interfaz en español. Los nombres se traducen automáticamente (`js/es.js`); el script se sigue escribiendo en inglés. Corrige traducciones en `data/nombres-es.json`.
- Si el script no tiene versión de cliente, al elegir «Script de cliente» se crea (en mapas se enlaza igual que el script base; prueba siempre con una copia del mapa).

## Íconos integrados, HUD sin script e importar .bytes de la tienda
- `js/iconos.js`: categorías de sprites predeterminados (Símbolo, Ícono, Objeto, Geométrico, Ícono pestaña, Formas naturales, **Armas** `Icon_HUD_<Arma>`, **Habilidades de personaje** `ui_icon_skill_<Personaje>`, variantes P/Z de símbolos). Aparecen en el selector de sprites como «(integrados)». Solo se incluyen nombres verificados en tus archivos; agrega los que falten en ese archivo.
- **HUD sin script**: se puede importar/exportar un HUD que solo trae interfaz (sin enlace ni grafo). Casilla «HUD sin script» en la pestaña HUD.
- **Importar plantilla** acepta `.zip` y `.bytes` crudos (los `<id>_1.bytes` de la tienda). Las plantillas de objetos (campo 15 = 1 o sin grafo) se detectan y se avisa que no se editan.

## Voltear imagen y URL de sprites predeterminada
- Imagen: atributo `flip=H` (horizontal), `flip=V` (vertical) o `flip=HV` (ambos). Se guarda en el campo 3 de la imagen (1/2/3), igual que el ejemplo HUD_Voltear. En el editor visual: botones «Contrarrestar (voltear)» ⇋ ⇅ en la propiedad de la imagen; la vista previa refleja la imagen.
- URL predeterminada de sprites por nombre: `https://raw.githubusercontent.com/0xMe/ff-obb-pngs/refs/heads/main/SPRITES/{icon}.png` (se agrega al inicio de la lista; los usuarios con lista guardada la reciben una sola vez).

## Cambios (editor de bloques y editor de HUD, ronda móvil)
**Bloques**
- Táctil: se arrastra desde cualquier parte del bloque (también sobre sus campos); umbral de 4 px; los bloques no hacen scroll del lienzo.
- Fn con retorno: al sacar instrucciones del cuerpo, el «Regresar [Resultado]» se queda en la Fn.
- Mantener presionado (móvil) / clic derecho (PC) en un espacio vacío: menú *Borrar todo*, *Ordenar bloques*, *Restaurar todos* y *Abrir papelera*.
- Papelera: al arrastrar un bloque aparece una papelera abajo al centro; también guarda lo que borras con la barra del bloque o arrastrando a la paleta. Botón «Papelera» en el panel derecho: Restaurar todos, Vaciar papelera y restaurar/quitar uno por uno.
- Soltar un valor sobre una ranura ocupada lo reemplaza (el valor anterior queda suelto en el lienzo).
- `+= −= ×= ÷=` solo para variables Entero/Flotante (también se infiere del valor inicial de «Variable temporal»).
- Funciones: con retorno solo generan bloque de ranura; sin retorno solo bloque de instrucción.
- Buscador 🔎 de entidades y propiedades en «Establecer/Obtener propiedad»: lista en español con el nombre real debajo.
- Paneles más pequeños en móvil, botón de salir menos alto, panel Deshacer/Rehacer centrado.

**HUD**
- Jerarquía (panel izquierdo): asa ⠿ para arrastrar al instante; la pulsación larga ya no se cancela al mover el dedo.
- Selector de sprites: las categorías integradas ahora muestran miniatura (URL `{icon}`), y hay selección múltiple (☑) para agregar varios como imágenes o botones; botón 🖼＋ en la barra.
- Selección múltiple: seleccionar arrastrando un recuadro (con ☑ activado, Shift, o mantener pulsado un espacio vacío), ordenar en cuadrícula (columnas × filas) y escalar todos (%).

## Ronda 3
- Bloques: panel derecho entre la X y Depurar sin solaparse (con scroll si no cabe); zoom separado de Depurar; X más a la derecha; paleta separada del borde y botones más grandes en móvil; el scroll vertical del panel de bloques ya no suelta un bloque (solo un toque corto lo agrega).
- HUD multi-selección: los valores (columnas, separación, escala, «mover posiciones») se conservan; sección «Coordenadas de la selección» (X, Y, W, H del conjunto; cada widget conserva su posición relativa); en la jerarquía puedes arrastrar toda la selección para hacerla hija de otra entidad (límite `MAX_HIJOS = 200` en `js/editor.js`).
- Guardado: los scripts de un grafo se reparten en columnas (Fn hacia la izquierda, eventos hacia la derecha, 6 filas por columna, 1800 de ancho). Ajustable: `CTS.LAYOUT = {rows, colW, rowH}` o `localStorage.cts_rows`.

## Ronda 5

- **Plantillas guardadas**: en el editor de bloques, `Plantilla → 📂 Plantillas guardadas…` agrega el script de una plantilla (BlockTemplate o HudTemplate) al script abierto. En el editor visual del HUD, el botón 📂 inserta la interfaz de un HudTemplate como hijo de la selección. Fuentes: biblioteca del repositorio o archivo subido (.zip/.bytes).
- **Editor de bloques**: el espacio vacío dentro de un script ahora permite mover la vista; los scripts (Fn y eventos) se agarran desde el pie y el borde izquierdo; barra de desplazamiento de la paleta rediseñada; bloque «Color» con paleta; los tipos se normalizan (Cadena = String = Text, etc.) al comprobar compatibilidad de ranuras.
- **Cambio de editor**: botón en la barra superior para pasar entre el editor visual del HUD y el de bloques (HUD de plantilla). El botón «🧩 Bloques (pantalla completa)» usa el mismo estilo que «🖼 Editor visual».
- **HUD**: el estado apagado (👁) se conserva; todos los widgets pueden tener hijos; máximo 5 niveles sin contar el padre principal.
- **Script cliente**: un HUD que sólo trae script de cliente se importa con el script en «Script Cliente» y se exporta sin gráfico de bloque.
- **Páginas externas** agrupadas en un menú: Item IDs, Procesador .bytes, Pixel Art.
- `tools/pixel-art/`: generador de pixel art dividido en archivos (usa `js/core.js`).
- `tools/aprendiz/`: herramienta oculta (sin enlaces) que aprende bloques desde .zip/.bytes y los guarda en el mismo almacenamiento del Taller; muestra si ya existen, con registro, código editable y selección manual o automática.
- Se quitó el botón «Aprender .bytes».

## Ronda 6

- Plantillas guardadas: lista con nombre bajo la portada, sin subida de archivos; la biblioteca se explora con una sola consulta y respaldo local para no agotar el límite de la API.
- Editores en pantalla completa: se cierran al pasar a vertical en el teléfono; al cambiar entre HUD y bloques se mantiene el modo horizontal. El cambio también está en los HUDs del mapa.
- Mapa: se pueden agregar scripts Global, de Equipo, de Jugador y de HUD cuando faltan, y crear HUDs nuevos.
- Selector de scripts del editor de bloques: los grupos (Objetos, Script HUD) ya se expanden.
- Bloques: los sueltos quedan encima; «Variable temporal» sin valor inicial.
- Selector de sprites: categorías por rareza y por tipo de ítem.
- Items: tres diseños (selector junto a los filtros).
- Pixel Art: botón de regreso y opción de abrir lo generado en el Taller.
- Aprendiz: lee mapas y subcarpetas, deja los zip anidados en espera y filtra por Todos / Nuevos / Aprendidos / Integrados.

## Ronda 7

- Pixel Art → Taller: corregido el error «importZip is not defined».
- Plantillas guardadas: el nombre queda bajo la portada.
- Diseños (`css/disenos.css` + `js/disenos.js`): Predeterminado, Papel (claro u oscuro a elección), Neón, Cyberpunk, Océano, Bosque y Atardecer.
- Bloques aprendidos: se publican en `data/bloques-aprendidos.json` (el Aprendiz tiene «Publicar para todos» con token de GitHub, o «Descargar JSON» para subirlo a mano). Se cargan para todos los usuarios. Los bloques agregados a mano siguen en el navegador.
- Búsqueda del editor de bloques: incluye los bloques agregados y aprendidos (grupo «Aprendidos y agregados») y busca por nombre en inglés.
- Selector de sprites: ordenar por rareza y por tipo de ítem son dos controles distintos y ordenan la lista de la categoría actual.
- Selector de scripts del editor de bloques: los grupos se abren y cierran aunque haya un script abierto, se recuerda el estado, y el orden es Global, Equipo, Jugador, HUD, Componentes, Objetos.
- Mapas: los HUD nuevos se pueden renombrar.
- Reglas: texto de HUD hasta 200 caracteres, texto de script hasta 500 (avisos al validar); los hijos heredan la opacidad del padre (editor, vista previa y simulador).
- Herramientas rápidas (iframe al 60 %): presupuesto del mapa, conversor de color, glosario de bloques, calculadora de vectores.
- ▶ Simular (editor de bloques): simulador de HUD y script con aviso de que es solo una simulación.
- 🌐 Traducir (pestañas Script y Script Cliente del HUD): reúne los textos del script y del HUD, permite desmarcar, elegir hasta 5 idiomas, traduce con un servicio en línea (registro de pendientes con traducción manual y «Agregar»; se guarda un diccionario local) y genera una sola función `PonerIdioma(Yo, Hud, Idioma)` que arma la lista con `SplitString` y reemplaza cada texto por `@Textos[n]`.

## Ronda 8

- Diseños independientes: el Taller y la página de ítems guardan su elección por separado. Papel claro pone letras blancas sobre fondos oscuros; Papel oscuro es negro total.
- Editor de bloques (pantalla completa): botón «Herramientas» en el panel derecho con Simular, Traducir (solo en scripts de HUD), Conversor de color y Glosario de bloques.
- Editor visual de HUD: botón «▶ Simular» junto a «Bloques» (HUD de plantilla o de mapa).
- «Cargar» plantilla desde un editor en pantalla completa pregunta si se agrega al diseño actual (en el HUD: raíz o hijo de una entidad que no supere 5 niveles) o se carga como nuevo.
- HUD de plantilla: las plantillas usadas se guardan en el navegador (hasta 10) y se puede cambiar entre ellas, borrar una o borrar todas.
- Importar un HUD cuya reconstrucción no es idéntica activa el «Modo seguro» automáticamente (se desactiva al editar el script). Corrige el HUD de emotes, que perdía los conversiones de tipo al reexportar.
- Traducir: la función generada se llama `Establecer Idioma(Yo, Hud, Idioma)` y no devuelve nada; los textos quedan en la variable `Textos`.
- Simulador: soporta paréntesis y conversiones de tipo, `Vector2Add/Sub/Mul`, `GetParent`, `GetChildren`, `CreateCustomHudWidget`, `SetHudWidgetParent` y `wait_frame`.
- Se quitó «Cargar ejemplo Panel Hacker» y los comentarios del código.
