import { fitOf, type Fit, type Slide } from './deck'
import { zip } from './zip'

// Слайд 16:9 размером 960x540 pt. Цвета повторяют токены интерфейса.
const PT = 12700
const W = 960
const H = 540
const INK = '0E1A3F'
const MUTED = '5A6685'
const BLUE = '2F43E0'
const SOFT = 'C9D0F5'
const WHITE = 'FFFFFF'
/** Размер пунктов в pt: тот же выбор Fit, что в предпросмотре. */
const BODY_PT: Record<Fit, number> = { l: 24, m: 20, s: 16 }
const NS =
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
  'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g
const esc = (s: string) =>
  s
    .replace(CONTROL, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const emu = (pt: number) => Math.round(pt * PT)

function xfrm(x: number, y: number, w: number, h: number) {
  return `<a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm>`
}

let nextId = 2
const id = () => nextId++

function rect(x: number, y: number, w: number, h: number, color: string, alpha = 100) {
  const n = id()
  const fill = alpha === 100 ? `<a:srgbClr val="${color}"/>` : `<a:srgbClr val="${color}"><a:alpha val="${alpha * 1000}"/></a:srgbClr>`
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${n}" name="Shape ${n}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill>${fill}</a:solidFill><a:ln><a:noFill/></a:ln></p:spPr>` +
    `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="ru-RU"/></a:p></p:txBody></p:sp>`
  )
}

interface Para {
  text: string
  size: number
  color: string
  bold?: boolean
  bullet?: boolean
  gapBefore?: number
}

function textBox(name: string, x: number, y: number, w: number, h: number, paras: Para[], anchor: 't' | 'b' = 't') {
  const n = id()
  const body = paras
    .map((p) => {
      const ppr = p.bullet
        ? `<a:pPr marL="${emu(20)}" indent="-${emu(20)}"><a:spcBef><a:spcPts val="${(p.gapBefore ?? 0) * 100}"/></a:spcBef><a:buClr><a:srgbClr val="${BLUE}"/></a:buClr><a:buFont typeface="Arial"/><a:buChar char="&#8226;"/></a:pPr>`
        : `<a:pPr marL="0" indent="0"><a:spcBef><a:spcPts val="${(p.gapBefore ?? 0) * 100}"/></a:spcBef><a:buNone/></a:pPr>`
      return (
        `<a:p>${ppr}<a:r><a:rPr lang="ru-RU" sz="${p.size * 100}" b="${p.bold ? 1 : 0}" dirty="0">` +
        `<a:solidFill><a:srgbClr val="${p.color}"/></a:solidFill><a:latin typeface="Arial"/><a:cs typeface="Arial"/></a:rPr>` +
        `<a:t>${esc(p.text)}</a:t></a:r></a:p>`
      )
    })
    .join('')
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${n}" name="${esc(name)} ${n}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr>${xfrm(x, y, w, h)}<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>` +
    `<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="${anchor}"><a:normAutofit/></a:bodyPr><a:lstStyle/>${body}</p:txBody></p:sp>`
  )
}

/** Четыре ступени знака платформы (как ui/StairMark). */
function stairs(x: number, y: number, size: number, color: string) {
  const k = size / 40
  return [8, 15, 22, 30]
    .map((h, i) => rect(x + (3 + i * 9.5) * k, y + (36 - h) * k, 7 * k, h * k, color, 25 + i * 25))
    .join('')
}

function slideXml(s: Slide, index: number, total: number, brand: string): string {
  nextId = 2
  const fit = fitOf(s.lines)
  let shapes = ''
  if (s.dark) {
    shapes += stairs(64, 64, 56, WHITE)
    shapes += textBox('Title', 64, 170, 832, 150, [{ text: s.title, size: 46, color: WHITE, bold: true }], 'b')
    shapes += textBox(
      'Body',
      64,
      340,
      832,
      150,
      s.lines.map((l, i) => ({ text: l, size: i === 0 ? 22 : 16, color: i === 0 ? WHITE : SOFT, gapBefore: i === 0 ? 0 : 8 })),
    )
  } else {
    shapes += rect(64, 60, 40, 4, BLUE)
    shapes += textBox('Title', 64, 80, 832, 80, [{ text: s.title, size: 34, color: INK, bold: true }])
    shapes += textBox(
      'Body',
      64,
      180,
      832,
      300,
      s.lines.map((l, i) => ({ text: l, size: BODY_PT[fit], color: INK, bullet: true, gapBefore: i === 0 ? 0 : BODY_PT[fit] * 0.6 })),
    )
    shapes += textBox('Footer', 64, 498, 600, 18, [{ text: brand, size: 11, color: MUTED }])
    shapes += textBox('Number', 800, 498, 96, 18, [{ text: `${index + 1} / ${total}`, size: 11, color: MUTED }])
  }
  const bg = s.dark ? INK : WHITE
  return (
    HEAD +
    `<p:sld ${NS}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="${bg}"/></a:solidFill><a:effectLst/></p:bgPr></p:bg>` +
    `<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>` +
    `<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>` +
    `${shapes}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
  )
}

const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const rels = (items: Array<[string, string, string]>) =>
  HEAD +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  items.map(([i, type, target]) => `<Relationship Id="${i}" Type="${REL}/${type}" Target="${target}"/>`).join('') +
  '</Relationships>'

const GROUP =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'

const THEME =
  HEAD +
  '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Bastau"><a:themeElements>' +
  '<a:clrScheme name="Bastau"><a:dk1><a:srgbClr val="0E1A3F"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="0E1A3F"/></a:dk2><a:lt2><a:srgbClr val="F4F6FD"/></a:lt2>' +
  '<a:accent1><a:srgbClr val="2F43E0"/></a:accent1><a:accent2><a:srgbClr val="1D4E89"/></a:accent2><a:accent3><a:srgbClr val="11705A"/></a:accent3><a:accent4><a:srgbClr val="5A6685"/></a:accent4><a:accent5><a:srgbClr val="B32D2D"/></a:accent5><a:accent6><a:srgbClr val="C9D0F5"/></a:accent6>' +
  '<a:hlink><a:srgbClr val="2F43E0"/></a:hlink><a:folHlink><a:srgbClr val="5A6685"/></a:folHlink></a:clrScheme>' +
  '<a:fontScheme name="Bastau"><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface="Arial"/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface="Arial"/></a:minorFont></a:fontScheme>' +
  '<a:fmtScheme name="Bastau"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>' +
  '<a:lnStyleLst><a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="12700"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>' +
  '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
  '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst></a:fmtScheme>' +
  '</a:themeElements></a:theme>'

/** Собирает PPTX из слайдов и возвращает Blob. */
export function buildPptx(slides: Slide[], brand: string): Blob {
  const n = slides.length
  const files = [
    {
      name: '[Content_Types].xml',
      data:
        HEAD +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
        '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
        '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
        '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
        slides.map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('') +
        '</Types>',
    },
    { name: '_rels/.rels', data: rels([['rId1', 'officeDocument', 'ppt/presentation.xml']]) },
    {
      name: 'ppt/presentation.xml',
      data:
        HEAD +
        `<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>` +
        `<p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join('')}</p:sldIdLst>` +
        `<p:sldSz cx="${emu(W)}" cy="${emu(H)}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    },
    {
      name: 'ppt/_rels/presentation.xml.rels',
      data: rels([
        ['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'],
        ['rId2', 'theme', 'theme/theme1.xml'],
        ...slides.map((_, i): [string, string, string] => [`rId${i + 3}`, 'slide', `slides/slide${i + 1}.xml`]),
      ]),
    },
    {
      name: 'ppt/slideMasters/slideMaster1.xml',
      data:
        HEAD +
        `<p:sldMaster ${NS}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${GROUP}</p:spTree></p:cSld>` +
        '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
        '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>',
    },
    {
      name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      data: rels([
        ['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'],
        ['rId2', 'theme', '../theme/theme1.xml'],
      ]),
    },
    {
      name: 'ppt/slideLayouts/slideLayout1.xml',
      data:
        HEAD +
        `<p:sldLayout ${NS} type="blank" preserve="1"><p:cSld name="Blank"><p:spTree>${GROUP}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
    },
    {
      name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      data: rels([['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']]),
    },
    { name: 'ppt/theme/theme1.xml', data: THEME },
    ...slides.flatMap((s, i) => [
      { name: `ppt/slides/slide${i + 1}.xml`, data: slideXml(s, i, n, brand) },
      { name: `ppt/slides/_rels/slide${i + 1}.xml.rels`, data: rels([['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml']]) },
    ]),
  ]
  return new Blob([zip(files)], {
    type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  })
}
