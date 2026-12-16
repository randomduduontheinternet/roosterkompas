/**
 * Magister levert omschrijvingen, aantekeningen en ELO-inhoud als HTML aan.
 * Zonder conversie belanden tags als `<p>` en `<br>` letterlijk in de app en in
 * agenda-notities. Deze helpers zetten zulke HTML om naar leesbare platte tekst.
 */

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  apos: "'",
  bull: '•',
  ccedil: 'ç',
  eacute: 'é',
  egrave: 'è',
  euml: 'ë',
  gt: '>',
  hellip: '…',
  iuml: 'ï',
  laquo: '«',
  ldquo: '“',
  lsquo: '‘',
  lt: '<',
  mdash: '—',
  nbsp: ' ',
  ndash: '–',
  ntilde: 'ñ',
  ouml: 'ö',
  quot: '"',
  raquo: '»',
  rdquo: '”',
  rsquo: '’',
  szlig: 'ß',
  uuml: 'ü',
};

const LINE_BREAK = /<br\b[^>]*>/gi;
const LIST_ITEM = /<li\b[^>]*>/gi;
const BLOCK_BOUNDARY =
  /<\/(?:p|div|li|ul|ol|h[1-6]|tr|td|th|table|blockquote|section|article|figure|figcaption|dd|dt|dl|pre)\s*>/gi;
const ANY_TAG = /<[^>]*>/g;

function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, (match, entity: string) => {
    if (entity.startsWith('#')) {
      const hexadecimal = entity[1]?.toLowerCase() === 'x';
      const code = Number.parseInt(entity.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try {
          return String.fromCodePoint(code);
        } catch {
          return match;
        }
      }
      return match;
    }

    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

export function htmlToPlainText(value: string): string {
  if (!value) return '';

  const stripped = value
    .replace(/\r\n?/g, '\n')
    .replace(LINE_BREAK, '\n')
    .replace(LIST_ITEM, '• ')
    .replace(BLOCK_BOUNDARY, '\n')
    .replace(ANY_TAG, '');

  return decodeEntities(stripped)
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Zet HTML om naar platte tekst en geeft `undefined` terug als er niets overblijft. */
export function htmlToPlainTextOrUndefined(
  value: string | null | undefined,
): string | undefined {
  if (!value) return undefined;
  const text = htmlToPlainText(value);
  return text.length > 0 ? text : undefined;
}

/** Eerste niet-lege waarde, na HTML-conversie. */
export function firstPlainText(
  ...values: (string | null | undefined)[]
): string | undefined {
  for (const value of values) {
    const text = htmlToPlainTextOrUndefined(value);
    if (text) return text;
  }
  return undefined;
}
