import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file), "utf8");
const tokensCss = read("src/foundations/tokens.css");
const FILES = {
  input: "src/components/input/input.css",
  button: "src/components/button/button.css",
};
const SVG = `<svg class="ambar-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

async function setFixture(page, { theme = "dark", files = [], body = "" }) {
  const styles = [tokensCss, ...files.map((file) => read(file))].join("\n");
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><head><meta charset="utf-8"><style>${styles}</style></head><body>${body}</body></html>`,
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

const groupBody = (prefix) => `
  <input id="${prefix}StandSm" class="ambar-input" data-size="sm" type="text" value="Standalone" aria-label="standalone sm">
  <input id="${prefix}StandMd" class="ambar-input" data-size="md" type="text" value="Standalone" aria-label="standalone md">
  <input id="${prefix}StandLg" class="ambar-input" data-size="lg" type="text" value="Standalone" aria-label="standalone lg">
  <div id="${prefix}GroupSm" class="ambar-input-group">${SVG}<input id="${prefix}InputSm" class="ambar-input" data-size="sm" type="text" value="Group" aria-label="group sm"></div>
  <div id="${prefix}GroupMd" class="ambar-input-group">${SVG}<input id="${prefix}InputMd" class="ambar-input" data-size="md" type="text" value="Group" aria-label="group md"></div>
  <div id="${prefix}GroupLg" class="ambar-input-group">${SVG}<input id="${prefix}InputLg" class="ambar-input" data-size="lg" type="text" value="Group" aria-label="group lg"></div>`;

async function measureHeights(page, prefix) {
  return page.evaluate((key) => {
    const height = (id) => document.getElementById(`${key}${id}`).getBoundingClientRect().height;
    const group = (id) => {
      const element = document.getElementById(`${key}Group${id}`);
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const input = document.getElementById(`${key}Input${id}`);
      const inputStyle = getComputedStyle(input);
      const icon = element.querySelector(".ambar-icon");
      return {
        height: rect.height,
        borderTopWidth: style.borderTopWidth,
        borderRightWidth: style.borderRightWidth,
        backgroundColor: style.backgroundColor,
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        iconWidth: getComputedStyle(icon).width,
        iconZIndex: getComputedStyle(icon).zIndex,
        inputHeight: input.getBoundingClientRect().height,
        inputBorderTopColor: inputStyle.borderTopColor,
        inputBackgroundColor: inputStyle.backgroundColor,
      };
    };
    return {
      standSm: height("StandSm"),
      standMd: height("StandMd"),
      standLg: height("StandLg"),
      sm: group("Sm"),
      md: group("Md"),
      lg: group("Lg"),
    };
  }, prefix);
}

test("group height and input geometry match a standalone input for sm, md and lg on desktop and touch", async ({ page, browser }) => {
  await setFixture(page, { files: [FILES.input], body: groupBody("d") });
  const desktop = await measureHeights(page, "d");
  expect(desktop.standSm).toBe(28);
  expect(desktop.standMd).toBe(34);
  expect(desktop.standLg).toBe(42);
  for (const [size, key] of [["Sm", "sm"], ["Md", "md"], ["Lg", "lg"]]) {
    const item = desktop[key];
    expect(item.height, `${key} group height`).toBe(desktop[`stand${size}`]);
    expect(item.inputHeight, `${key} input height`).toBe(desktop[`stand${size}`]);
    expect(item.borderTopWidth, `${key} group border top`).toBe("0px");
    expect(item.borderRightWidth, `${key} group border right`).toBe("0px");
    expect(item.backgroundColor, `${key} group background`).toBe("rgba(0, 0, 0, 0)");
    expect(item.outlineStyle, `${key} group outline style`).toBe("none");
    expect(item.iconWidth, `${key} icon width`).toBe(key === "lg" ? "20px" : "16px");
    expect(item.iconZIndex, `${key} icon paints above the input`).toBe("1");
  }
  expect(desktop.sm.inputBorderTopColor).toBe(await tokenColor(page, "--ambar-input-border-color"));
  expect(desktop.sm.inputBackgroundColor).toBe(await tokenColor(page, "--ambar-input-bg"));

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const touchPage = await context.newPage();
  try {
    await setFixture(touchPage, { files: [FILES.input], body: groupBody("t") });
    expect(await touchPage.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
    const touch = await measureHeights(touchPage, "t");
    expect(touch.standSm).toBe(32);
    expect(touch.standMd).toBe(40);
    expect(touch.standLg).toBe(48);
    for (const [size, key] of [["Sm", "sm"], ["Md", "md"], ["Lg", "lg"]]) {
      const item = touch[key];
      expect(item.height, `touch ${key} group height`).toBe(touch[`stand${size}`]);
      expect(item.inputHeight, `touch ${key} input height`).toBe(touch[`stand${size}`]);
      expect(item.iconWidth, `touch ${key} icon width`).toBe(key === "lg" ? "20px" : "16px");
    }
  } finally {
    await context.close();
  }
});

test("clicking top edge, bottom edge, leading icon and start padding focuses the grouped input in LTR and RTL", async ({ page }) => {
  const group = (dir, prefix) => `
    <div id="${prefix}Group" class="ambar-input-group" dir="${dir}" style="width:320px;margin:20px">
      ${SVG.replace("<svg ", `<svg id="${prefix}Icon" `)}
      <input id="${prefix}Input" class="ambar-input" type="text" value="Amber Studio" aria-label="${prefix} field" style="width:320px">
      <button id="${prefix}Action" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="${prefix} clear">${SVG}</button>
    </div>`;
  await setFixture(page, { files: [FILES.input, FILES.button], body: group("ltr", "ltr") + group("rtl", "rtl") });
  const blur = () => page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : null));
  for (const prefix of ["ltr", "rtl"]) {
    const inputId = `${prefix}Input`;
    const geometry = await page.evaluate((key) => {
      const rect = (id) => document.getElementById(id).getBoundingClientRect();
      const groupRect = rect(`${key}Group`);
      const iconRect = rect(`${key}Icon`);
      return {
        group: { left: groupRect.left, right: groupRect.right, top: groupRect.top, bottom: groupRect.bottom },
        icon: { x: iconRect.left + iconRect.width / 2, y: iconRect.top + iconRect.height / 2 },
        direction: getComputedStyle(document.getElementById(`${key}Group`)).direction,
      };
    }, prefix);
    const centerX = (geometry.group.left + geometry.group.right) / 2;
    for (const [name, x, y] of [
      ["top edge", centerX, geometry.group.top + 1],
      ["bottom edge", centerX, geometry.group.bottom - 1],
      ["leading icon", geometry.icon.x, geometry.icon.y],
      ["start padding", geometry.direction === "ltr" ? geometry.group.left + 4 : geometry.group.right - 4, (geometry.group.top + geometry.group.bottom) / 2],
    ]) {
      await blur();
      await page.mouse.click(x, y);
      expect(await page.evaluate(() => document.activeElement?.id), `${prefix} ${name}`).toBe(inputId);
    }
  }
});

test("grouped input keeps its own focus, invalid, disabled and hover visuals equal to standalone in both themes", async ({ page }) => {
  for (const theme of ["dark", "light"]) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const body = `
      <input id="standFocus" class="ambar-input" type="text" value="Focus" aria-label="standalone focus">
      <input id="standInvalid" class="ambar-input" type="text" value="bad" aria-invalid="true" aria-label="standalone invalid">
      <input id="standDisabled" class="ambar-input" type="text" value="off" disabled aria-label="standalone disabled">
      <input id="standHover" class="ambar-input" type="text" value="hover" aria-label="standalone hover">
      <div id="grpFocus" class="ambar-input-group">${SVG}<input id="inpFocus" class="ambar-input" type="text" value="Focus" aria-label="group focus"></div>
      <div id="grpInvalid" class="ambar-input-group">${SVG}<input id="inpInvalid" class="ambar-input" type="text" value="bad" aria-invalid="true" aria-label="group invalid"></div>
      <div id="grpDisabled" class="ambar-input-group">${SVG}<input id="inpDisabled" class="ambar-input" type="text" value="off" disabled aria-label="group disabled"></div>
      <div id="grpHover" class="ambar-input-group">${SVG}<input id="inpHover" class="ambar-input" type="text" value="hover" aria-label="group hover"></div>`;
    await setFixture(page, { theme, files: [FILES.input], body });
    const read = (id) => page.evaluate((elementId) => {
      const style = getComputedStyle(document.getElementById(elementId));
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        borderTopColor: style.borderTopColor,
        borderTopWidth: style.borderTopWidth,
        backgroundColor: style.backgroundColor,
        color: style.color,
      };
    }, id);
    await page.locator("#standFocus").focus();
    const standFocus = await read("standFocus");
    await page.locator("#inpFocus").focus();
    const groupFocus = await read("inpFocus");
    expect(groupFocus, `${theme} focus`).toEqual(standFocus);
    expect(groupFocus.outlineStyle).toBe("solid");
    expect(groupFocus.outlineWidth).toBe("2px");
    expect(groupFocus.outlineColor).toBe(await tokenColor(page, "--ambar-input-focus-ring-color"));

    const standInvalid = await read("standInvalid");
    expect(await read("inpInvalid"), `${theme} invalid`).toEqual(standInvalid);
    expect(standInvalid.outlineColor).toBe(await tokenColor(page, "--ambar-input-error-line-color"));

    const standDisabled = await read("standDisabled");
    expect(await read("inpDisabled"), `${theme} disabled`).toEqual(standDisabled);
    expect(standDisabled.backgroundColor).toBe(await tokenColor(page, "--ambar-input-disabled-bg"));

    await page.locator("#standHover").hover();
    const standHover = (await read("standHover")).backgroundColor;
    await page.locator("#inpHover").hover();
    expect((await read("inpHover")).backgroundColor, `${theme} hover`).toBe(standHover);
    expect(standHover).toBe(await tokenColor(page, "--ambar-input-bg-hover"));

    for (const id of ["grpFocus", "grpInvalid", "grpDisabled", "grpHover"]) {
      const style = await page.locator(`#${id}`).evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          borderTopWidth: computed.borderTopWidth,
          backgroundColor: computed.backgroundColor,
          outlineStyle: computed.outlineStyle,
        };
      });
      expect(style, `${theme} ${id} draws no state`).toEqual({
        borderTopWidth: "0px",
        backgroundColor: "rgba(0, 0, 0, 0)",
        outlineStyle: "none",
      });
    }
  }
});

test("group reserves logical padding, adapts when children are added or removed and drops group data-size and aria-invalid", async ({ page }) => {
  const action = (id, extra = "") =>
    `<button id="${id}" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Clear" ${extra}>${SVG}</button>`;
  const body = `
    <div id="plain" class="ambar-input-group"><input id="plainInput" class="ambar-input" type="text" value="Plain"></div>
    <div id="lead" class="ambar-input-group">${SVG}<input id="leadInput" class="ambar-input" type="text" value="Lead"></div>
    <div id="trail" class="ambar-input-group"><input id="trailInput" class="ambar-input" type="text" value="Trail">${SVG}</div>
    <div id="both" class="ambar-input-group">${SVG}<input id="bothInput" class="ambar-input" type="text" value="Both">${action("bothAction")}</div>
    <div id="lg" class="ambar-input-group">${SVG}<input id="lgInput" class="ambar-input" data-size="lg" type="text" value="Large"></div>
    <div id="rtlBoth" class="ambar-input-group" dir="rtl">${SVG}<input id="rtlInput" class="ambar-input" type="text" value="Rtl">${action("rtlAction")}</div>
    <div id="legacy" class="ambar-input-group" data-size="lg" aria-invalid="true">${SVG}<input id="legacyInput" class="ambar-input" type="text" value="Legacy"></div>
    <div id="dyn" class="ambar-input-group"><input id="dynInput" class="ambar-input" type="text" value="Dynamic"></div>`;
  await setFixture(page, { files: [FILES.input, FILES.button], body });
  const padding = (id) => page.locator(`#${id}`).evaluate((element) => {
    const style = getComputedStyle(element);
    return { left: style.paddingLeft, right: style.paddingRight };
  });
  expect(await padding("plainInput")).toEqual({ left: "10px", right: "10px" });
  expect(await padding("leadInput")).toEqual({ left: "32px", right: "10px" });
  expect(await padding("trailInput")).toEqual({ left: "10px", right: "44px" });
  expect(await padding("bothInput")).toEqual({ left: "32px", right: "44px" });
  expect(await padding("lgInput")).toEqual({ left: "36px", right: "10px" });
  expect(await page.locator("#lead .ambar-icon").evaluate((element) => getComputedStyle(element).width)).toBe("16px");
  expect(await page.locator("#lg .ambar-icon").evaluate((element) => getComputedStyle(element).width)).toBe("20px");
  expect(await padding("rtlInput")).toEqual({ left: "44px", right: "32px" });

  const legacy = await page.evaluate(() => {
    const group = document.getElementById("legacy");
    const input = document.getElementById("legacyInput");
    const icon = group.querySelector(".ambar-icon");
    return {
      height: input.getBoundingClientRect().height,
      iconWidth: getComputedStyle(icon).width,
      inputOutlineStyle: getComputedStyle(input).outlineStyle,
      groupOutlineStyle: getComputedStyle(group).outlineStyle,
      groupBorderWidth: getComputedStyle(group).borderTopWidth,
    };
  });
  expect(legacy).toEqual({
    height: 34,
    iconWidth: "16px",
    inputOutlineStyle: "none",
    groupOutlineStyle: "none",
    groupBorderWidth: "0px",
  });

  expect(await padding("dynInput")).toEqual({ left: "10px", right: "10px" });
  await page.evaluate(() => {
    const group = document.getElementById("dyn");
    const input = document.getElementById("dynInput");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "ambar-icon");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("viewBox", "0 0 24 24");
    group.insertBefore(icon, input);
  });
  expect(await padding("dynInput")).toEqual({ left: "32px", right: "10px" });
  await page.evaluate(() => {
    const group = document.getElementById("dyn");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ambar-button";
    button.dataset.variant = "ghost";
    button.dataset.size = "sm";
    button.setAttribute("data-icon-only", "");
    button.setAttribute("aria-label", "Clear");
    button.innerHTML = '<svg class="ambar-icon" viewBox="0 0 24 24" aria-hidden="true"></svg>';
    group.append(button);
  });
  expect(await padding("dynInput")).toEqual({ left: "32px", right: "44px" });
  await page.evaluate(() => document.querySelector("#dyn .ambar-button").remove());
  expect(await padding("dynInput")).toEqual({ left: "32px", right: "10px" });
  await page.evaluate(() => document.querySelector("#dyn .ambar-icon").remove());
  expect(await padding("dynInput")).toEqual({ left: "10px", right: "10px" });
});

test("text stays clear of icons and actions in LTR and RTL", async ({ page }) => {
  const action = (id) => `<button id="${id}" class="ambar-button" type="button" data-variant="ghost" data-size="sm" data-icon-only aria-label="Clear">${SVG}</button>`;
  const body = `
    <div id="ltrGroup" class="ambar-input-group" dir="ltr" style="width:320px">${SVG.replace("<svg ", '<svg id="ltrIcon" ')}<input id="ltrInput" class="ambar-input" type="text" value="Amber Studio">${action("ltrAction")}</div>
    <div id="rtlGroup" class="ambar-input-group" dir="rtl" style="width:320px">${SVG.replace("<svg ", '<svg id="rtlIcon" ')}<input id="rtlInput" class="ambar-input" type="text" value="Amber Studio">${action("rtlAction")}</div>
    <div id="ltrTrailGroup" class="ambar-input-group" dir="ltr" style="width:320px"><input id="ltrTrailInput" class="ambar-input" type="text" value="Trail">${SVG.replace("<svg ", '<svg id="ltrTrailIcon" ')}</div>
    <div id="rtlTrailGroup" class="ambar-input-group" dir="rtl" style="width:320px"><input id="rtlTrailInput" class="ambar-input" type="text" value="Trail">${SVG.replace("<svg ", '<svg id="rtlTrailIcon" ')}</div>`;
  await setFixture(page, { files: [FILES.input, FILES.button], body });
  const layout = await page.evaluate(() => {
    const inspect = (inputId, iconId, actionId = null) => {
      const input = document.getElementById(inputId);
      const icon = document.getElementById(iconId);
      const inputRect = input.getBoundingClientRect();
      const style = getComputedStyle(input);
      const action = actionId ? document.getElementById(actionId) : null;
      const iconRect = icon.getBoundingClientRect();
      const actionRect = action ? action.getBoundingClientRect() : null;
      return {
        direction: getComputedStyle(input).direction,
        content: {
          left: inputRect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
          right: inputRect.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight),
        },
        input: { left: inputRect.left, right: inputRect.right, top: inputRect.top, bottom: inputRect.bottom },
        icon: { left: iconRect.left, right: iconRect.right },
        action: actionRect ? { left: actionRect.left, right: actionRect.right } : null,
      };
    };
    return {
      ltr: inspect("ltrInput", "ltrIcon", "ltrAction"),
      rtl: inspect("rtlInput", "rtlIcon", "rtlAction"),
      ltrTrail: inspect("ltrTrailInput", "ltrTrailIcon"),
      rtlTrail: inspect("rtlTrailInput", "rtlTrailIcon"),
    };
  });
  const ltr = layout.ltr;
  expect(ltr.icon.right + 6, "LTR leading icon clears text").toBeLessThanOrEqual(ltr.content.left + 0.5);
  expect(ltr.action.left - 6, "LTR action clears text").toBeGreaterThanOrEqual(ltr.content.right - 0.5);
  expect(ltr.action.right).toBeLessThanOrEqual(ltr.input.right - 10 + 0.5);
  const rtl = layout.rtl;
  expect(rtl.icon.left - 6, "RTL leading icon clears text").toBeGreaterThanOrEqual(rtl.content.right - 0.5);
  expect(rtl.action.right + 6, "RTL action clears text").toBeLessThanOrEqual(rtl.content.left + 0.5);
  expect(rtl.action.left).toBeGreaterThanOrEqual(rtl.input.left + 10 - 0.5);
  expect(layout.ltrTrail.icon.left).toBeGreaterThanOrEqual(layout.ltrTrail.content.right + 6 - 0.5);
  expect(layout.rtlTrail.icon.right).toBeLessThanOrEqual(layout.rtlTrail.content.left - 6 + 0.5);
});

const actionBody = (prefix) => ["sm", "md", "lg"]
  .map(
    (size) => `
      <div id="${prefix}Group-${size}" class="ambar-input-group" style="width:320px">
        ${SVG.replace("<svg ", `<svg id="${prefix}Icon-${size}" `)}
        <input id="${prefix}Input-${size}" class="ambar-input" data-size="${size}" type="text" value="Amber Studio" aria-label="${size} field">
        <button id="${prefix}Action-${size}" class="ambar-button" type="button" data-variant="ghost" data-size="${size}" data-icon-only data-focus aria-label="${size} clear">${SVG.replace("<svg ", `<svg id="${prefix}ActionIcon-${size}" `)}</button>
      </div>`,
  )
  .join("");

async function measureActions(page, prefix) {
  return page.evaluate((key) => {
    const sizes = ["sm", "md", "lg"];
    return Object.fromEntries(
      sizes.map((size) => {
        const input = document.getElementById(`${key}Input-${size}`);
        const button = document.getElementById(`${key}Action-${size}`);
        const icon = document.getElementById(`${key}ActionIcon-${size}`);
        const inputRect = input.getBoundingClientRect();
        const buttonRect = button.getBoundingClientRect();
        const inputStyle = getComputedStyle(input);
        const buttonStyle = getComputedStyle(button);
        return [
          size,
          {
            inputHeight: inputRect.height,
            buttonWidth: buttonRect.width,
            buttonHeight: buttonRect.height,
            topInset: buttonRect.top - inputRect.top,
            bottomInset: inputRect.bottom - buttonRect.bottom,
            leftInset: buttonRect.left - inputRect.left,
            rightInset: inputRect.right - buttonRect.right,
            borderWidth: parseFloat(inputStyle.borderTopWidth),
            outlineStyle: buttonStyle.outlineStyle,
            outlineWidth: parseFloat(buttonStyle.outlineWidth),
            outlineOffset: parseFloat(buttonStyle.outlineOffset),
            iconWidth: getComputedStyle(icon).width,
          },
        ];
      }),
    );
  }, prefix);
}

test("action button size is identical with input.css before or after button.css and stays inside the input with its focus ring", async ({ page }) => {
  const orders = [
    ["input-first", [FILES.input, FILES.button]],
    ["button-first", [FILES.button, FILES.input]],
  ];
  const measured = {};
  for (const [order, files] of orders) {
    await setFixture(page, { files, body: actionBody(order) });
    const result = await measureActions(page, order);
    measured[order] = result;
    for (const [size, item] of Object.entries(result)) {
      expect(item.inputHeight, `${order} ${size} input height`).toBe({ sm: 28, md: 34, lg: 42 }[size]);
      expect(item.buttonWidth, `${order} ${size} button width`).toBe(28);
      expect(item.buttonHeight, `${order} ${size} button height`).toBe(size === "lg" ? 30 : 26);
      expect(item.iconWidth, `${order} ${size} action icon width`).toBe(size === "lg" ? "20px" : "16px");
      expect(item.topInset, `${order} ${size} top inset`).toBeGreaterThanOrEqual(item.borderWidth);
      expect(item.bottomInset, `${order} ${size} bottom inset`).toBeGreaterThanOrEqual(item.borderWidth);
      expect(item.leftInset, `${order} ${size} left inset`).toBeGreaterThanOrEqual(item.borderWidth);
      expect(item.rightInset, `${order} ${size} right inset`).toBeGreaterThanOrEqual(item.borderWidth);
      expect(item.outlineStyle, `${order} ${size} action focus outline`).toBe("solid");
      expect(item.outlineWidth, `${order} ${size} action focus width`).toBe(2);
      expect(item.outlineOffset, `${order} ${size} action focus inset`).toBe(-2);
      expect(-item.outlineOffset, `${order} ${size} focus ring stays inside button box`).toBeGreaterThanOrEqual(item.outlineWidth);
    }
  }
  expect(measured["button-first"]).toEqual(measured["input-first"]);
});
