/* ---------- generación de código ---------- */
const nm=()=>$('#name').value.trim()||'Pixel Art';
function hudWidgets(px){
  const rs=rects();const X0=-ST.W*px/2,Y0=ST.H*px/2;const f=v=>Number.isInteger(v)?String(v):String(Math.round(v*100)/100);
  let t=`hud name="${nm().replace(/"/g,"'")}" id=2 size=1048x590\ncontainer Box pos=0,0 size=100,100\n    container Arte pos=0,0 size=100,100\n`;
  rs.forEach((r,i)=>{t+=`        image p${i+1} pos=${f(X0+(r.x+r.w/2)*px)},${f(Y0-(r.y+r.h/2)*px)} size=${f(r.w*px)},${f(r.h*px)} color=${colHex(ST.pal[r.c])}FF sprite=${SQ}\n`});
  return{text:t,count:rs.length+2}}
const HELP=`fn \`Widget por Ruta\`(Ruta: String) -> any:
    pass
    return GetWidgetFromCustomHudByString(GetEntityOwner(ThisEntity()), ThisEntity(), Ruta)

fn \`Wait Frame\`(Índice: Int):
    if (Índice % 48) == 0:
        wait_frame()
`;
function fnCode(){
  const rows=runs();const pal=ST.pal.map(p=>p.join(',')).join(',');
  let c=`fn \`Pixel Art Filas\`() -> List:\n    var Filas: List = []\n`;
  rows.forEach(r=>{c+=`    ListAppend(Filas, "${r.join(',')}")\n`});
  c+=`    return Filas\n\n`;
  c+=`fn \`Pixel Art\`(Padre: any, \`Tamaño Píxel\`: Int, \`Origen X\`: Int, \`Origen Y\`: Int):
    var Paleta: List = (SplitString("${pal}", ",") as ListT_String)
    var Colores: List = []
    for j in range(0, ArrayLength(Paleta), 3):
        var R: Int, \`Ok R\`: Bool = String2Int((Paleta[(j as any)] as any))
        var G: Int, \`Ok G\`: Bool = String2Int((Paleta[(j as any) + 1] as any))
        var B: Int, \`Ok B\`: Bool = String2Int((Paleta[(j as any) + 2] as any))
        ListAppend(Colores, ColorGet(R, G, B))
    var Filas: List = \`Pixel Art Filas\`()
    for y in range(0, ArrayLength(Filas), 1):
        \`Wait Frame\`(y)
        var Fila: any = Filas[(y as any)]
        if Fila != "":
            var Datos: List = (SplitString(Fila, ",") as ListT_String)
            for i in range(0, ArrayLength(Datos), 3):
                \`Wait Frame\`(i)
                var X: Int, \`Ok X\`: Bool = String2Int((Datos[(i as any)] as any))
                var Ancho: Int, \`Ok A\`: Bool = String2Int((Datos[(i as any) + 1] as any))
                var Color: Int, \`Ok C\`: Bool = String2Int((Datos[(i as any) + 2] as any))
                var Imagen: any = CreateCustomHudWidget(1, ThisEntity(), Padre)
                set(As(Imagen, "any"), "HudImageWidget", "HudImageWidget.Color", (Colores[(Color as any)] as any))
                set(As(Imagen, "any"), "HudImageWidget", "HudWidget.Size", vec2(Ancho * \`Tamaño Píxel\`, \`Tamaño Píxel\`))
                set(As(Imagen, "any"), "HudImageWidget", "HudWidget.AnchorPosition", vec3(\`Origen X\` + ((X * \`Tamaño Píxel\`) + ((Ancho * \`Tamaño Píxel\`) / 2)), \`Origen Y\` - ((y * \`Tamaño Píxel\`) + (\`Tamaño Píxel\` / 2)), 0))
                set(As(Imagen, "any"), "HudImageWidget", "HudImageWidget.SpriteName", (As("${SQ}", "SpriteID") as SpriteID))
`;
  return c}
function px(){return Math.max(1,Math.round(+$('#px').value||8))}
function hudWithScriptCode(){
  const p=px();const X0=-Math.round(ST.W*p/2),Y0=Math.round(ST.H*p/2);
  return `on awake:\n    set((ThisEntity() as CustomHud), "CustomHud", "CustomHud.Depth", 99999)\n    wait_frame()\n    \`Pixel Art\`(\`Widget por Ruta\`("Box/Arte"), ${p}, ${X0}, ${Y0})\n\n${HELP}\n${fnCode()}`}
