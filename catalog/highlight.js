const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;" };
const escape = (text) => text.replace(/[&<>]/g, (char) => ESCAPES[char]);
const span = (kind, text) => `<span class="tok-${kind}">${escape(text)}</span>`;

function highlightTag(tag) {
  let waitingName = true;
  let out = "";
  for (const token of tag.match(/<\/?|\/?>|[\w:@.-]+|"[^"]*"|'[^']*'|\s+|./g) ?? []) {
    if (/^\s+$/.test(token)) out += escape(token);
    else if (token === "<" || token === "</" || token === ">" || token === "/>") out += span("punct", token);
    else if (token[0] === '"' || token[0] === "'") out += span("string", token);
    else if (waitingName && /^[\w:@.-]+$/.test(token)) {
      out += span("tag", token);
      waitingName = false;
    } else if (token === "=") out += span("punct", token);
    else if (/^[\w:@.-]+$/.test(token)) out += span("attr", token);
    else out += span("punct", token);
  }
  return out;
}

export function highlight(source) {
  let out = "";
  let rest = source;
  while (rest) {
    let match;
    if ((match = /^<!--[\s\S]*?-->/.exec(rest))) out += span("comment", match[0]);
    else if ((match = /^<\/?[A-Za-z][^>]*>/.exec(rest))) out += highlightTag(match[0]);
    else if ((match = /^"(?:[^"\\]|\\.)*"|^'(?:[^'\\]|\\.)*'/.exec(rest))) out += span("string", match[0]);
    else if ((match = /^(?:import|from|npm|install)\b/.exec(rest))) out += span("keyword", match[0]);
    else if ((match = /^[{}();,=]/.exec(rest))) out += span("punct", match[0]);
    else if ((match = /^[A-Za-z_$][\w$./@-]*/.exec(rest))) out += span("plain", match[0]);
    else if ((match = /^\s+/.exec(rest))) out += escape(match[0]);
    else if ((match = /^./.exec(rest))) out += span("plain", match[0]);
    else break;
    rest = rest.slice(match[0].length);
  }
  return out;
}
