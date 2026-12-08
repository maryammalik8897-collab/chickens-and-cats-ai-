export interface AspectDimensions {
  width: number;
  height: number;
}

export function getAspectDimensions(aspectRatio: string): AspectDimensions {
  switch (aspectRatio) {
    case '16:9':
      return { width: 1280, height: 720 };
    case '9:16':
      return { width: 720, height: 1280 };
    case '4:3':
      return { width: 1024, height: 768 };
    case '3:4':
      return { width: 768, height: 1024 };
    case '1:1':
    default:
      return { width: 1024, height: 1024 };
  }
}

export function sanitizeSvgMarkup(rawSvg: string, aspectRatio = '16:9'): string {
  const { width, height } = getAspectDimensions(aspectRatio);
  let cleaned = String(rawSvg || '').trim();

  // Strip markdown fences if model wrapped output
  cleaned = cleaned.replace(/^```(?:svg|xml)?\s*/i, '').replace(/```\s*$/i, '').trim();

  // Remove dangerous elements & attributes
  cleaned = cleaned
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');

  const svgMatch = cleaned.match(/<svg[\s\S]*<\/svg>/i);
  if (svgMatch) {
    cleaned = svgMatch[0];
  } else {
    cleaned = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${cleaned}</svg>`;
  }

  if (!/xmlns\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  if (!/viewBox\s*=/i.test(cleaned)) {
    cleaned = cleaned.replace(/^<svg/i, `<svg viewBox="0 0 ${width} ${height}"`);
  }

  return cleaned;
}

export function svgToDataUrl(svgMarkup: string): string {
  const utf8Bytes = new TextEncoder().encode(svgMarkup);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }
  const base64 =
    typeof Buffer !== 'undefined'
      ? Buffer.from(utf8Bytes).toString('base64')
      : btoa(binary);
  return `data:image/svg+xml;base64,${base64}`;
}
