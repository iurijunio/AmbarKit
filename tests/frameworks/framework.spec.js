import { test, expect } from "@playwright/test";

function watch(page) {
  const messages = [];
  page.on("pageerror", (error) => messages.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") {
      messages.push(`${message.type()}: ${message.text()}`);
    }
  });
  return messages;
}

async function ready(page) {
  await page.goto("/");
  await expect(page.locator("#workspace")).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          globalThis[Symbol.for("@gemakit/ambar.tooltip")] &&
            globalThis[Symbol.for("@gemakit/ambar.dialog")],
        ),
      ),
    )
    .toBe(true);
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

function isOpen(page, selector) {
  return page.locator(selector).evaluate((element) => {
    return element.matches(":popover-open") || element.getAttribute("data-open") === "true";
  });
}

test("component styles and tokens are applied from the packed CSS", async ({ page }) => {
  const errors = watch(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ready(page);

  const tokens = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    return [
      "--ambar-color-bg",
      "--ambar-button-primary-bg",
      "--ambar-input-border-color",
      "--ambar-card-bg",
      "--ambar-tooltip-gap",
      "--ambar-dialog-backdrop",
    ].map((name) => [name, style.getPropertyValue(name).trim()]);
  });
  for (const [name, value] of tokens) expect(value, name).not.toBe("");

  expect(await cssValue(page, "#save", "min-height")).toBe("34px");
  expect(await cssValue(page, "#save", "border-radius")).toBe("2px");
  expect(await cssValue(page, "#save", "background-color")).toBe(
    await tokenColor(page, "--ambar-button-primary-bg"),
  );
  expect(await cssValue(page, "#workspace", "min-height")).toBe("34px");
  expect(await cssValue(page, "#workspace", "border-top-color")).toBe(
    await tokenColor(page, "--ambar-input-border-color"),
  );
  expect(await cssValue(page, "#role", "min-height")).toBe("34px");
  expect(await cssValue(page, "#role", "border-top-color")).toBe(
    await tokenColor(page, "--ambar-select-border-color"),
  );
  expect(await cssValue(page, "#message", "border-top-color")).toBe(
    await tokenColor(page, "--ambar-textarea-border-color"),
  );
  expect(await cssValue(page, ".ambar-radio__mark", "border-radius")).toBe("50%");
  expect(await cssValue(page, ".ambar-radio__mark", "background-color")).toBe(
    await tokenColor(page, "--ambar-radio-checked-bg"),
  );
  expect(await cssValue(page, ".ambar-checkbox__box", "width")).toBe("18px");
  const field = await page.locator(".ambar-field").first().evaluate((element) => {
    const style = getComputedStyle(element);
    return { display: style.display, gap: style.rowGap };
  });
  expect(field).toEqual({ display: "flex", gap: "4px" });
  expect(await cssValue(page, ".ambar-card", "padding-top")).toBe("20px");
  expect(await cssValue(page, ".ambar-card", "border-radius")).toBe("4px");
  expect(await cssValue(page, ".ambar-card", "background-color")).toBe(
    await tokenColor(page, "--ambar-card-bg"),
  );
  expect(await cssValue(page, "#invite-dialog", "border-radius")).toBe("4px");
  expect(await cssValue(page, "#invite-dialog", "overflow-y")).toBe("auto");
  expect(await cssValue(page, "#tip", "position")).toBe("fixed");
  expect(await cssValue(page, "#tip", "border-radius")).toBe("2px");
  expect(errors).toEqual([]);
});

test("two-way binding survives a framework re-render and resets from state", async ({ page }) => {
  const errors = watch(page);
  await ready(page);

  await expect(page.locator("#workspace")).toHaveValue("Amber Studio");
  await expect(page.locator("#role")).toHaveValue("editor");
  await expect(page.locator("#notifications")).toBeChecked();
  await expect(page.locator("#message")).toHaveValue("Leave at reception.");
  await expect(page.locator("#delivery-standard")).toBeChecked();
  await expect(page.locator("#state")).toHaveText("Amber Studio|editor|true|Leave at reception.|standard");

  await page.locator("#workspace").fill("Grace Hopper");
  await page.locator("#role").selectOption("admin");
  await page.locator("#notifications").uncheck();
  await page.locator("#message").fill("Ring the bell.");
  await page.locator("#delivery-express").check();
  await expect(page.locator("#notifications")).not.toBeChecked();
  await expect(page.locator("#delivery-express")).toBeChecked();
  await expect(page.locator("#state")).toHaveText("Grace Hopper|admin|false|Ring the bell.|express");

  await page.locator("#rerender").click();
  await expect(page.locator("#tick")).toHaveText("1");
  await expect(page.locator("#workspace")).toHaveValue("Grace Hopper");
  await expect(page.locator("#role")).toHaveValue("admin");
  await expect(page.locator("#notifications")).not.toBeChecked();
  await expect(page.locator("#message")).toHaveValue("Ring the bell.");
  await expect(page.locator("#delivery-express")).toBeChecked();
  await expect(page.locator("#state")).toHaveText("Grace Hopper|admin|false|Ring the bell.|express");

  await page.locator("#workspace").fill("After re-render");
  await expect(page.locator("#state")).toHaveText("After re-render|admin|false|Ring the bell.|express");

  await page.locator("#defaults").click();
  await expect(page.locator("#workspace")).toHaveValue("Amber Studio");
  await expect(page.locator("#role")).toHaveValue("editor");
  await expect(page.locator("#notifications")).toBeChecked();
  await expect(page.locator("#message")).toHaveValue("Leave at reception.");
  await expect(page.locator("#delivery-standard")).toBeChecked();
  await expect(page.locator("#state")).toHaveText("Amber Studio|editor|true|Leave at reception.|standard");
  expect(errors).toEqual([]);
});

test("submitting the form does not reload the page", async ({ page }) => {
  const errors = watch(page);
  await ready(page);
  await page.evaluate(() => {
    window.__ambarSubmitProbe = "same-document";
  });

  await page.locator("#save").click();
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => window.__ambarSubmitProbe)).toBe("same-document");
  await expect(page.locator("#state")).toHaveText("Amber Studio|editor|true|Leave at reception.|standard");
  expect(errors).toEqual([]);
});

test("dialog opens with native command, Escape closes it and focus returns", async ({ page }) => {
  const errors = watch(page);
  await ready(page);
  const opener = page.locator("#open-dialog");
  const dialog = page.locator("#invite-dialog");

  await opener.click();
  await expect(dialog).toHaveJSProperty("open", true);
  expect(
    await page.evaluate(() => document.querySelector("#invite-dialog")?.contains(document.activeElement)),
  ).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveJSProperty("open", false);
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("open-dialog");

  await opener.click();
  await expect(dialog).toHaveJSProperty("open", true);
  await page.locator("#close-dialog").click();
  await expect(dialog).toHaveJSProperty("open", false);
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("open-dialog");
  expect(errors).toEqual([]);
});

test("dialog fallback works without native command and closedby support", async ({ page }) => {
  const errors = watch(page);
  await page.addInitScript(() => {
    delete HTMLButtonElement.prototype.commandForElement;
    delete HTMLDialogElement.prototype.closedBy;
  });
  await ready(page);
  expect(
    await page.evaluate(() => ({
      command: "commandForElement" in HTMLButtonElement.prototype,
      closedBy: "closedBy" in HTMLDialogElement.prototype,
    })),
  ).toEqual({ command: false, closedBy: false });

  await page.evaluate(() => {
    const append = (id, command, text, parent) => {
      const trigger = document.createElement("span");
      trigger.id = id;
      trigger.setAttribute("role", "button");
      trigger.className = "ambar-button";
      trigger.setAttribute("commandfor", "invite-dialog");
      trigger.setAttribute("command", command);
      trigger.textContent = text;
      parent.append(trigger);
    };
    const dialog = document.getElementById("invite-dialog");
    append("fallback-open", "show-modal", "Fallback open", document.body);
    append("fallback-close", "close", "Fallback close", dialog);
  });
  const dialog = page.locator("#invite-dialog");

  await page.locator("#fallback-open").click();
  await expect(dialog).toHaveJSProperty("open", true);
  await page.locator("#fallback-close").click();
  await expect(dialog).toHaveJSProperty("open", false);

  await page.locator("#fallback-open").click();
  await expect(dialog).toHaveJSProperty("open", true);
  await page.evaluate(() => {
    const dialog = document.getElementById("invite-dialog");
    dialog.dispatchEvent(
      new PointerEvent("pointerdown", { clientX: 4, clientY: 4, bubbles: true, cancelable: true, pointerId: 1 }),
    );
    dialog.dispatchEvent(new MouseEvent("click", { clientX: 4, clientY: 4, bubbles: true, cancelable: true }));
  });
  await expect(dialog).toHaveJSProperty("open", false);
  expect(errors).toEqual([]);
});

test("tooltip opens on hover and keyboard focus, Esc dismisses it", async ({ page }) => {
  const errors = watch(page);
  await ready(page);
  const trigger = page.locator("#tip-trigger");

  await trigger.hover();
  await expect.poll(() => isOpen(page, "#tip")).toBe(true);
  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#tip")).toBe(false);

  await page.locator("#tip-before").focus();
  await page.keyboard.press("Tab");
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("tip-trigger");
  await expect.poll(() => isOpen(page, "#tip")).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#tip")).toBe(false);
  await page.waitForTimeout(80);
  expect(await isOpen(page, "#tip")).toBe(false);

  await page.keyboard.press("Tab");
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("tip-after");
  await page.keyboard.press("Shift+Tab");
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("tip-trigger");
  await expect.poll(() => isOpen(page, "#tip")).toBe(true);
  await page.keyboard.press("Escape");
  await expect.poll(() => isOpen(page, "#tip")).toBe(false);
  expect(errors).toEqual([]);
});

test("tooltip works after its trigger is removed and after a re-render while open", async ({ page }) => {
  const errors = watch(page);
  await ready(page);

  await page.locator("#tip-trigger").hover();
  await expect.poll(() => isOpen(page, "#tip")).toBe(true);
  await page.locator("#toggle-trigger").evaluate((element) => element.click());
  await expect(page.locator("#tip-trigger")).toHaveCount(0);
  await expect.poll(() => isOpen(page, "#tip")).toBe(false);
  await page.mouse.move(5, 5);

  await page.locator("#toggle-trigger").click();
  await expect(page.locator("#tip-trigger")).toHaveCount(1);
  await page.locator("#tip-trigger").hover();
  await expect.poll(() => isOpen(page, "#tip")).toBe(true);

  await page.locator("#rerender").evaluate((element) => element.click());
  await expect(page.locator("#tick")).toHaveText("1");
  await page.waitForTimeout(80);
  expect(await isOpen(page, "#tip")).toBe(true);

  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#tip")).toBe(false);
  await page.locator("#tip-trigger").hover();
  await expect.poll(() => isOpen(page, "#tip")).toBe(true);
  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#tip")).toBe(false);
  expect(errors).toEqual([]);
});

test("unmount and remount leave one working registration", async ({ page }) => {
  const errors = watch(page);
  await ready(page);
  const registered = () =>
    page.evaluate(() => ({
      tooltip: Boolean(globalThis[Symbol.for("@gemakit/ambar.tooltip")]),
      dialog: Boolean(globalThis[Symbol.for("@gemakit/ambar.dialog")]),
    }));

  expect(await registered()).toEqual({ tooltip: true, dialog: true });
  await page.locator("#toggle-kit").click();
  await expect(page.locator("#workspace")).toHaveCount(0);
  await expect.poll(registered).toEqual({ tooltip: false, dialog: false });

  await page.locator("#toggle-kit").click();
  await expect(page.locator("#workspace")).toBeVisible();
  await expect.poll(registered).toEqual({ tooltip: true, dialog: true });

  await page.locator("#tip-trigger").hover();
  await expect.poll(() => isOpen(page, "#tip")).toBe(true);
  await page.mouse.move(5, 5);
  await expect.poll(() => isOpen(page, "#tip")).toBe(false);

  await page.locator("#open-dialog").click();
  await expect(page.locator("#invite-dialog")).toHaveJSProperty("open", true);
  await page.keyboard.press("Escape");
  await expect(page.locator("#invite-dialog")).toHaveJSProperty("open", false);
  await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe("open-dialog");
  expect(errors).toEqual([]);
});
