export interface ExtractedLabelPrefs {
  entries: Record<string, string>;
}

const LABEL_KEY_REGEX = /<(BE\.Prefs\.Label(?:Colors|Names)\.[^>\s]+)>([\s\S]*?)<\/\1>/g;

export function extractLabelPrefs(prefsXml: string): ExtractedLabelPrefs {
  const entries: Record<string, string> = {};
  let match: RegExpExecArray | null;
  const regex = new RegExp(LABEL_KEY_REGEX.source, 'g');
  while ((match = regex.exec(prefsXml)) !== null) {
    entries[match[1]] = match[2];
  }
  return { entries };
}

function escapeXmlRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function injectLabelPrefs(targetPrefsXml: string, extracted: ExtractedLabelPrefs): string {
  let updated = targetPrefsXml;
  const keys = Object.keys(extracted.entries);
  if (keys.length === 0) return updated;

  const missingTags: string[] = [];

  for (const key of keys) {
    const value = extracted.entries[key];
    const tagRegex = new RegExp(`<${escapeXmlRegex(key)}>[\\s\\S]*?<\\/${escapeXmlRegex(key)}>`, 'g');
    if (tagRegex.test(updated)) {
      updated = updated.replace(tagRegex, `<${key}>${value}</${key}>`);
    } else {
      missingTags.push(`    <${key}>${value}</${key}>`);
    }
  }

  if (missingTags.length > 0) {
    const closingIdx = updated.lastIndexOf('</');
    if (closingIdx !== -1) {
      updated =
        updated.slice(0, closingIdx) +
        missingTags.join('\n') +
        '\n' +
        updated.slice(closingIdx);
    } else {
      updated += '\n' + missingTags.join('\n');
    }
  }

  return updated;
}
