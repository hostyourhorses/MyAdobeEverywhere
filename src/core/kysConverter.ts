import { XMLBuilder, XMLParser, XMLValidator } from 'fast-xml-parser';
import { Platform } from './types';

export interface KysConversionOptions {
  sourceOs: Platform;
  targetOs: Platform;
  preserveLiteral?: boolean;
}

export interface KysConversionResult {
  xml: string;
  convertedCount: number;
  warnings: string[];
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  preserveOrder: false
});

const builder = new XMLBuilder({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  format: true
});

const MAC_SYSTEM_CONFLICTS = new Set(['H', 'Q', 'TAB']);

function swapModifiers(
  node: Record<string, unknown>,
  direction: 'win-to-mac' | 'mac-to-win'
): boolean {
  let changed = false;
  if (direction === 'win-to-mac') {
    const ctrl = node['modifier.ctrl'];
    const meta = node['modifier.meta'];
    if (ctrl !== undefined || meta !== undefined) {
      if (ctrl !== undefined) node['modifier.meta'] = ctrl;
      else delete node['modifier.meta'];
      if (meta !== undefined) node['modifier.ctrl'] = meta;
      else delete node['modifier.ctrl'];
      changed = true;
    }
  } else {
    const meta = node['modifier.meta'];
    const ctrl = node['modifier.ctrl'];
    if (meta !== undefined || ctrl !== undefined) {
      if (meta !== undefined) node['modifier.ctrl'] = meta;
      else delete node['modifier.ctrl'];
      if (ctrl !== undefined) node['modifier.meta'] = ctrl;
      else delete node['modifier.meta'];
      changed = true;
    }
  }
  return changed;
}

function collectMacConflict(node: Record<string, unknown>, warnings: string[]): void {
  const hasMeta = node['modifier.meta'] === true || node['modifier.meta'] === 'true';
  const virtualKey = typeof node['virtualkey'] === 'string' ? node['virtualkey'].toUpperCase() : '';
  if (hasMeta && MAC_SYSTEM_CONFLICTS.has(virtualKey)) {
    warnings.push(`Possível conflito com atalho de sistema macOS: Cmd+${virtualKey}`);
  }
}

export function convertKysXml(
  xmlInput: string,
  options: KysConversionOptions
): KysConversionResult {
  const validation = XMLValidator.validate(xmlInput);
  if (validation !== true) {
    throw new Error(`XML .kys inválido: ${validation.err.msg}`);
  }

  if (options.sourceOs === options.targetOs || options.preserveLiteral) {
    return { xml: xmlInput, convertedCount: 0, warnings: [] };
  }

  const direction = options.sourceOs === 'win32' ? 'win-to-mac' : 'mac-to-win';
  const parsed = parser.parse(xmlInput) as Record<string, unknown>;
  const warnings: string[] = [];
  let convertedCount = 0;

  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== 'object') return;
    const obj = value as Record<string, unknown>;

    if ('virtualkey' in obj || 'modifier.ctrl' in obj || 'modifier.meta' in obj) {
      if (swapModifiers(obj, direction)) {
        convertedCount++;
      }
      if (options.targetOs === 'darwin') {
        collectMacConflict(obj, warnings);
      }
    }

    for (const child of Object.values(obj)) {
      visit(child);
    }
  };

  visit(parsed);

  const outputXml = builder.build(parsed);
  const postValidation = XMLValidator.validate(outputXml);
  if (postValidation !== true) {
    throw new Error(`XML .kys pós-conversão inválido: ${postValidation.err.msg}`);
  }

  return {
    xml: outputXml,
    convertedCount,
    warnings: Array.from(new Set(warnings))
  };
}
