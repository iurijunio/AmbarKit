import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const tokensCss = read("src/foundations/tokens.css");
const componentNames = readdirSync(path.join(root, "src/components"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const FILES = Object.fromEntries(componentNames.map((name) => [name, `src/components/${name}/${name}.css`]));

function icon(name, extra = "") {
  const raw = read(`node_modules/lucide-static/icons/${name}.svg`)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\sclass="[^"]*"/, ' class="ambar-icon"')
    .replace("<svg", `<svg aria-hidden="true"${extra ? ` ${extra}` : ""}`);
  return raw;
}

async function setFixture(page, { theme = "dark", files = [], body = "" }) {
  const styles = [tokensCss, ...files.map((file) => read(file))].join("\n");
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"><style>${styles}</style></head><body>${body}</body></html>`,
  );
}

function cssValue(page, selector, property, pseudo = null) {
  return page.evaluate(
    ({ selector, property, pseudo }) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error(`Missing element: ${selector}`);
      return getComputedStyle(element, pseudo).getPropertyValue(property);
    },
    { selector, property, pseudo },
  );
}

function tokenColor(page, token) {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;";
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, token);
}

test(".ambar-icon contract: token size, inherited colour, no pointer events and untouched stroke width", async ({ page }) => {
  const body = `
    <div id="scope" style="color: rgb(1, 2, 3)">
      <svg id="custom" class="ambar-icon" viewBox="0 0 10 10" aria-hidden="true" style="stroke-width:1.5px"><circle cx="5" cy="5" r="4" fill="none" stroke="currentColor"/></svg>
    </div>
    <button id="btnSm" class="ambar-button" type="button" data-size="sm">${icon("search", 'id="btnIconSm"')}Small</button>
    <button id="btnMd" class="ambar-button" type="button">${icon("search", 'id="btnIconMd"')}Medium</button>
    <button id="btnLg" class="ambar-button" type="button" data-size="lg">${icon("search", 'id="btnIconLg"')}Large</button>
    <div class="ambar-input-group">${icon("search", 'id="groupIconSm"')}<input class="ambar-input" data-size="sm" type="text" aria-label="Small field"></div>
    <div class="ambar-input-group">${icon("search", 'id="groupIconLg"')}<input class="ambar-input" data-size="lg" type="text" aria-label="Large field"></div>`;
  await setFixture(page, { files: [FILES.button, FILES.input], body });

  const contract = await page.evaluate(() => {
    const style = getComputedStyle(document.getElementById("custom"));
    return {
      display: style.display,
      flexGrow: style.flexGrow,
      flexShrink: style.flexShrink,
      flexBasis: style.flexBasis,
      width: style.width,
      height: style.height,
      color: style.color,
      pointerEvents: style.pointerEvents,
      strokeWidth: style.strokeWidth,
    };
  });
  expect(contract).toEqual({
    display: "inline-block",
    flexGrow: "0",
    flexShrink: "0",
    flexBasis: "auto",
    width: "16px",
    height: "16px",
    color: "rgb(1, 2, 3)",
    pointerEvents: "none",
    strokeWidth: "1.5px",
  });

  for (const [selector, width] of [
    ["#btnIconSm", "16px"],
    ["#btnIconMd", "16px"],
    ["#btnIconLg", "20px"],
    ["#groupIconSm", "16px"],
    ["#groupIconLg", "20px"],
  ]) {
    expect(await cssValue(page, selector, "width"), `${selector} width`).toBe(width);
    expect(await cssValue(page, selector, "height"), `${selector} height`).toBe(width);
    expect(await cssValue(page, selector, "stroke-width"), `${selector} stroke width`).toBe("2px");
  }
});

test("icons follow their button text colour in every variant and state", async ({ page }) => {
  const body = `
    <button id="default" class="ambar-button" type="button">${icon("search", 'id="defaultIcon"')}Save</button>
    <button id="primary" class="ambar-button" type="button" data-variant="primary">${icon("search", 'id="primaryIcon"')}Save</button>
    <button id="secondary" class="ambar-button" type="button" data-variant="secondary">${icon("search", 'id="secondaryIcon"')}Cancel</button>
    <button id="ghost" class="ambar-button" type="button" data-variant="ghost">${icon("search", 'id="ghostIcon"')}Skip</button>
    <button id="danger" class="ambar-button" type="button" data-variant="danger">${icon("search", 'id="dangerIcon"')}Delete</button>
    <button id="disabled" class="ambar-button" type="button" disabled>${icon("search", 'id="disabledIcon"')}Off</button>`;
  await setFixture(page, { files: [FILES.button], body });
  for (const id of ["default", "primary", "secondary", "ghost", "danger", "disabled"]) {
    expect(await cssValue(page, `#${id}Icon`, "color"), `${id} icon colour`).toBe(await cssValue(page, `#${id}`, "color"));
  }
});

test("button icons never sit under labels in LTR or RTL", async ({ page }) => {
  const body = `
    <div dir="ltr">
      <button id="ltrLead" class="ambar-button" type="button">${icon("search", 'id="ltrLeadIcon"')}Lead</button>
      <button id="ltrTrail" class="ambar-button" type="button" data-variant="secondary">Trail${icon("arrow-right", 'id="ltrTrailIcon"')}</button>
    </div>
    <div dir="rtl">
      <button id="rtlLead" class="ambar-button" type="button">${icon("search", 'id="rtlLeadIcon"')}Lead</button>
      <button id="rtlTrail" class="ambar-button" type="button" data-variant="secondary">Trail${icon("arrow-right", 'id="rtlTrailIcon"')}</button>
    </div>`;
  await setFixture(page, { files: [FILES.button], body });
  const layout = await page.evaluate(() => {
    const read = (buttonId, iconId) => {
      const button = document.getElementById(buttonId);
      const icon = document.getElementById(iconId);
      const buttonRect = button.getBoundingClientRect();
      const iconRect = icon.getBoundingClientRect();
      const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeValue.trim()) break;
      }
      const range = document.createRange();
      range.selectNodeContents(node);
      const textRect = range.getBoundingClientRect();
      return {
        button: { left: buttonRect.left, right: buttonRect.right, top: buttonRect.top, bottom: buttonRect.bottom },
        icon: { left: iconRect.left, right: iconRect.right, top: iconRect.top, bottom: iconRect.bottom },
        text: { left: textRect.left, right: textRect.right, top: textRect.top, bottom: textRect.bottom },
      };
    };
    return {
      ltrLead: read("ltrLead", "ltrLeadIcon"),
      ltrTrail: read("ltrTrail", "ltrTrailIcon"),
      rtlLead: read("rtlLead", "rtlLeadIcon"),
      rtlTrail: read("rtlTrail", "rtlTrailIcon"),
    };
  });
  for (const [name, item] of Object.entries(layout)) {
    expect(item.icon.left, `${name} icon inside button left`).toBeGreaterThanOrEqual(item.button.left - 1);
    expect(item.icon.right, `${name} icon inside button right`).toBeLessThanOrEqual(item.button.right + 1);
    expect(item.text.left, `${name} text inside button left`).toBeGreaterThanOrEqual(item.button.left - 1);
    expect(item.text.right, `${name} text inside button right`).toBeLessThanOrEqual(item.button.right + 1);
    const separated = item.icon.right <= item.text.left + 0.5 || item.text.right <= item.icon.left + 0.5;
    expect(separated, `${name} icon and text must not overlap`).toBe(true);
  }
  expect(layout.ltrLead.icon.right).toBeLessThanOrEqual(layout.ltrLead.text.left + 0.5);
  expect(layout.ltrTrail.text.right).toBeLessThanOrEqual(layout.ltrTrail.icon.left + 0.5);
  expect(layout.rtlLead.icon.left).toBeGreaterThanOrEqual(layout.rtlLead.text.right - 0.5);
  expect(layout.rtlTrail.text.left).toBeGreaterThanOrEqual(layout.rtlTrail.icon.right - 0.5);
});

test("icon-only buttons are square across sizes and variants with accessible names", async ({ page }) => {
  const variants = ["primary", "secondary", "ghost", "danger"];
  const sizes = [["sm", 28, 16], ["md", 34, 16], ["lg", 42, 20]];
  const body = variants
    .flatMap((variant) =>
      sizes.map(([size]) => {
        const id = `${variant}-${size}`;
        const variantAttr = variant === "primary" ? "primary" : variant;
        return `<button id="btn-${id}" class="ambar-button" type="button" data-variant="${variantAttr}" data-icon-only data-size="${size}" aria-label="Icon ${variant} ${size}">${icon("x", `id="icon-${id}"`)}</button>`;
      }),
    )
    .join("");
  await setFixture(page, { files: [FILES.button], body });
  for (const variant of variants) {
    for (const [size, edge, iconSize] of sizes) {
      const id = `btn-${variant}-${size}`;
      const box = await page.locator(`#${id}`).boundingBox();
      expect(box?.width, `${id} width`).toBe(edge);
      expect(box?.height, `${id} height`).toBe(edge);
      expect(await cssValue(page, `#${id}`, "padding-left"), `${id} padding left`).toBe("0px");
      expect(await cssValue(page, `#${id}`, "padding-right"), `${id} padding right`).toBe("0px");
      expect(await cssValue(page, `#icon-${variant}-${size}`, "width"), `${id} icon`).toBe(`${iconSize}px`);
      await expect(page.getByRole("button", { name: `Icon ${variant} ${size}`, exact: true })).toHaveCount(1);
    }
  }
});

test("data-icon-only false behaves as absent while empty, true and absent values work", async ({ page }) => {
  const body = `
    <button id="absent" class="ambar-button" type="button">${icon("x")}Label</button>
    <button id="empty" class="ambar-button" type="button" data-icon-only aria-label="Empty">${icon("x")}</button>
    <button id="true" class="ambar-button" type="button" data-icon-only="true" aria-label="True">${icon("x")}</button>
    <button id="false" class="ambar-button" type="button" data-icon-only="false">${icon("x")}Label</button>`;
  await setFixture(page, { files: [FILES.button], body });
  const read = (id) =>
    page.locator(`#${id}`).evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        width: rect.width,
        height: rect.height,
        paddingLeft: style.paddingLeft,
        paddingRight: style.paddingRight,
      };
    });
  const absent = await read("absent");
  const empty = await read("empty");
  const isTrue = await read("true");
  const isFalse = await read("false");
  expect(isFalse).toEqual(absent);
  expect(empty).toEqual(isTrue);
  expect(empty.width).toBe(empty.height);
  expect(empty.paddingLeft).toBe("0px");
  expect(empty.paddingRight).toBe("0px");
  expect(absent.width).toBeGreaterThan(absent.height);
  expect(absent.paddingLeft).toBe("12px");
  expect(absent.paddingRight).toBe("12px");
});

test("dialog header closes by mouse and keyboard and long titles fit 320px without a header still working", async ({ page }) => {
  const longTitle = "Invite a teammate to the Amber Studio workspace and choose their first review queue";
  const body = `
    <button id="open" class="ambar-button" type="button" data-variant="secondary" commandfor="dlg" command="show-modal">Open</button>
    <dialog id="dlg" class="ambar-dialog" closedby="any" aria-labelledby="dlg-title">
      <div class="ambar-dialog__header">
        <h2 class="ambar-dialog__title" id="dlg-title">${longTitle}</h2>
        <button id="closeX" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Close" commandfor="dlg" command="close">${icon("x", 'id="closeIcon"')}</button>
      </div>
      <p class="ambar-dialog__body">They get editor access to the workspace.</p>
      <div class="ambar-dialog__footer">
        <button class="ambar-button" type="button" data-variant="secondary" commandfor="dlg" command="close">Cancel</button>
      </div>
    </dialog>
    <dialog id="plain" class="ambar-dialog" open>
      <h2 class="ambar-dialog__title">Without header</h2>
      <p class="ambar-dialog__body">Still a column with title, body and footer.</p>
      <div class="ambar-dialog__footer"><button class="ambar-button" type="button">Close</button></div>
    </dialog>`;
  await page.setViewportSize({ width: 320, height: 480 });
  await setFixture(page, { files: [FILES.button, FILES.dialog], body });

  await page.locator("#open").click();
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(true);
  expect(await cssValue(page, "#dlg", "display")).toBe("flex");
  expect(await cssValue(page, "#dlg", "overflow-y")).toBe("auto");
  expect(await cssValue(page, "#closeIcon", "width")).toBe("16px");
  const geometry = await page.evaluate(() => {
    const dialog = document.getElementById("dlg");
    const header = dialog.querySelector(".ambar-dialog__header");
    const title = document.getElementById("dlg-title");
    const close = document.getElementById("closeX");
    const dialogRect = dialog.getBoundingClientRect();
    const titleRect = title.getBoundingClientRect();
    const closeRect = close.getBoundingClientRect();
    const titleStyle = getComputedStyle(title);
    const headerRect = header.getBoundingClientRect();
    return {
      dialogLeft: dialogRect.left,
      dialogRight: dialogRect.right,
      dialogScrollWidth: dialog.scrollWidth,
      dialogClientWidth: dialog.clientWidth,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      headerLeft: headerRect.left,
      headerRight: headerRect.right,
      titleLeft: titleRect.left,
      titleRight: titleRect.right,
      titleHeight: titleRect.height,
      lineHeight: parseFloat(titleStyle.lineHeight),
      closeLeft: closeRect.left,
      closeRight: closeRect.right,
      closeWidth: closeRect.width,
      closeHeight: closeRect.height,
    };
  });
  expect(geometry.dialogLeft).toBeGreaterThanOrEqual(0);
  expect(geometry.dialogRight).toBeLessThanOrEqual(320);
  expect(geometry.dialogScrollWidth).toBeLessThanOrEqual(geometry.dialogClientWidth);
  expect(geometry.documentOverflow).toBeLessThanOrEqual(0);
  expect(geometry.titleHeight).toBeGreaterThan(geometry.lineHeight * 1.5);
  expect(geometry.titleRight).toBeLessThanOrEqual(geometry.closeLeft + 0.5);
  expect(geometry.closeRight).toBeLessThanOrEqual(geometry.headerRight + 0.5);
  expect(geometry.closeWidth).toBe(28);
  expect(geometry.closeHeight).toBe(28);

  await page.locator("#closeX").click();
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(false);
  await page.locator("#open").click();
  await page.locator("#closeX").focus();
  await page.keyboard.press("Enter");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(false);
  await page.locator("#open").click();
  await page.locator("#closeX").focus();
  await page.keyboard.press("Space");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(false);
  await page.locator("#open").click();
  await page.keyboard.press("Escape");
  expect(await page.locator("#dlg").evaluate((dialog) => dialog.open)).toBe(false);

  expect(await cssValue(page, "#plain", "display")).toBe("flex");
  expect(await cssValue(page, "#plain", "flex-direction")).toBe("column");
  const plainOverflow = await page.locator("#plain").evaluate((dialog) => ({
    scrollWidth: dialog.scrollWidth,
    clientWidth: dialog.clientWidth,
    left: dialog.getBoundingClientRect().left,
    right: dialog.getBoundingClientRect().right,
  }));
  expect(plainOverflow.scrollWidth).toBeLessThanOrEqual(plainOverflow.clientWidth);
  expect(plainOverflow.left).toBeGreaterThanOrEqual(0);
  expect(plainOverflow.right).toBeLessThanOrEqual(320);
});

test("catalog clear and password demos update the value, type, label and icon", async ({ page }) => {
  await page.goto("/?theme=dark#/components/input");
  await page.evaluate(() => document.fonts.ready);
  const search = page.locator("#live-search");
  await expect(search).toHaveValue("amber studio");
  await page.locator('[data-demo-clear="live-search"]').click();
  await expect(search).toHaveValue("");
  expect(await search.evaluate((input) => document.activeElement === input)).toBe(true);

  const password = page.locator("#live-password");
  const toggle = page.locator("[data-demo-password]");
  await expect(toggle).not.toHaveAttribute("aria-pressed", /.*/);
  await expect(toggle).toHaveAttribute("aria-label", "Show password");
  await expect(password).toHaveAttribute("type", "password");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-label", "Hide password");
  await expect(password).toHaveAttribute("type", "text");
  await expect(toggle.locator('[data-password-icon="hide"]')).toBeVisible();
  await expect(toggle.locator('[data-password-icon="show"]')).toBeHidden();
  await page.evaluate(() => {
    document.getElementById("live-password").type = "password";
  });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-label", "Hide password");
  await expect(password).toHaveAttribute("type", "text");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-label", "Show password");
  await expect(password).toHaveAttribute("type", "password");
  await expect(toggle.locator('[data-password-icon="show"]')).toBeVisible();
  await expect(toggle.locator('[data-password-icon="hide"]')).toBeHidden();
});

test("dialog form autofocus focuses the email field on native open", async ({ page }) => {
  await page.goto("/?theme=dark#/components/dialog");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("#dialog-email")).toHaveAttribute("autofocus", "");
  const snippet = await page.locator('.snippet[data-label="Dialog HTML example"] code').textContent();
  expect(snippet).toContain("autofocus");
  await page.locator("#demo-dialog-open").click();
  expect(await page.locator("#demo-dialog").evaluate((dialog) => dialog.open)).toBe(true);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("dialog-email");
});

test("dialog header close button works with the registered fallback", async ({ page }) => {
  await page.addInitScript(() => {
    delete HTMLButtonElement.prototype.commandForElement;
    delete HTMLDialogElement.prototype.closedBy;
  });
  await page.goto("/?theme=dark#/components/dialog");
  await page.evaluate(() => document.fonts.ready);
  const features = await page.evaluate(() => ({
    command: "commandForElement" in HTMLButtonElement.prototype,
    closedBy: "closedBy" in HTMLDialogElement.prototype,
  }));
  expect(features).toEqual({ command: false, closedBy: false });
  await page.locator("#demo-dialog-open").click();
  expect(await page.locator("#demo-dialog").evaluate((dialog) => dialog.open)).toBe(true);
  expect(await page.evaluate(() => document.activeElement?.id)).toBe("dialog-email");
  const close = page.locator("#demo-dialog .ambar-dialog__header button[aria-label='Close']");
  await expect(close).toHaveCount(1);
  await close.click();
  expect(await page.locator("#demo-dialog").evaluate((dialog) => dialog.open)).toBe(false);
});

test("nested themes, prefers-contrast and forced-colors keep icons readable and the group line-free", async ({ page }) => {
  const body = `
    <div id="nested" data-theme="dark" style="color:var(--ambar-color-text)">
      ${icon("search", 'id="nestedIcon"')}
    </div>
    <div id="group" class="ambar-input-group">${icon("search", 'id="contrastIcon"')}<input id="groupInput" class="ambar-input" type="text" value="Text" aria-invalid="true"></div>`;
  await page.emulateMedia({ contrast: "more", reducedMotion: "reduce" });
  await setFixture(page, { theme: "light", files: [FILES.input], body });
  const nestedColors = await page.evaluate(() => {
    const nested = document.getElementById("nested");
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;color:var(--ambar-color-text)";
    nested.append(probe);
    const expected = getComputedStyle(probe).color;
    const outer = document.createElement("span");
    outer.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;color:var(--ambar-color-text)";
    document.body.append(outer);
    const outerExpected = getComputedStyle(outer).color;
    probe.remove();
    outer.remove();
    return { expected, outerExpected, icon: getComputedStyle(document.getElementById("nestedIcon")).color };
  });
  expect(nestedColors.icon).toBe(nestedColors.expected);
  expect(nestedColors.icon).not.toBe(nestedColors.outerExpected);
  expect(await cssValue(page, "#contrastIcon", "color")).toBe(await tokenColor(page, "--ambar-input-placeholder-color"));
  expect(await cssValue(page, "#group", "border-top-width")).toBe("0px");
  expect(await cssValue(page, "#group", "background-color")).toBe("rgba(0, 0, 0, 0)");

  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await setFixture(page, { theme: "light", files: [FILES.input], body });
  const system = await page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.display = "none";
    document.body.append(probe);
    const read = (value) => {
      probe.style.color = "";
      probe.style.color = value;
      return getComputedStyle(probe).color;
    };
    const colors = { ButtonText: read("ButtonText"), Highlight: read("Highlight"), Mark: read("Mark") };
    probe.remove();
    return colors;
  });
  expect(await cssValue(page, "#group", "border-top-width")).toBe("0px");
  expect(await cssValue(page, "#groupInput", "outline-color")).toBe(system.Mark);
  await page.locator("#groupInput").focus();
  expect(await cssValue(page, "#groupInput", "outline-color")).toBe(system.Highlight);
  expect(await cssValue(page, "#group", "outline-style")).toBe("none");
  expect(await cssValue(page, "#contrastIcon", "width")).toBe("16px");
});
