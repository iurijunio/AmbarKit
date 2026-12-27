export function icon(svg, attributes = "") {
  const clean = svg
    .replace(/<!--[\s\S]*?-->\s*/, "")
    .trim()
    .replace(/>\s+</g, "><")
    .replace(/\s+/g, " ");
  const withClass = clean.replace(/\sclass="([^"]*)"/, ' class="ambar-icon $1"');
  return withClass.replace("<svg", `<svg aria-hidden="true"${attributes ? ` ${attributes}` : ""}`);
}

export function iconCode(svg, attributes = "") {
  return icon(svg, attributes)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
