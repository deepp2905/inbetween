import { expect, test, type Locator } from '@playwright/test';

async function scrubTo(slider: Locator, value: number) {
  await slider.evaluate((node, next) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(node, String(next));
    node.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

test('minimal surface removes the old shell and starts with the panel collapsed', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('slider', { name: 'Scrub iterations' })).toHaveAttribute('aria-valuenow', '24');
  await expect(page.getByRole('complementary', { name: 'Tweak panel' })).toHaveCount(0);
  await expect(page.getByText('The journey is the work.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Compare previous' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open tweak panel' })).toBeVisible();
  await expect(page.locator('.demo-project')).toBeVisible();
});

test('fractional scrubbing interpolates actual properties without remounting', async ({ page }) => {
  await page.goto('/?v=1');
  const card = page.locator('.demo-project');
  await card.evaluate(el => el.setAttribute('data-continuity', 'preserved'));
  await scrubTo(page.getByRole('slider', { name: 'Scrub iterations' }), 1.5);
  await expect.poll(() => card.evaluate(el => parseFloat(getComputedStyle(el).borderRadius))).toBeCloseTo(8, 1);
  await expect(card).toHaveAttribute('data-continuity', 'preserved');
  await scrubTo(page.getByRole('slider', { name: 'Scrub iterations' }), 2.5);
  await expect.poll(() => page.locator('.demo-mark-wrap').evaluate(el => parseFloat(getComputedStyle(el).width))).toBeCloseTo(18, 1);
  await expect(card).toHaveAttribute('data-continuity', 'preserved');
});

test('real dragging follows continuously and settles to a saved iteration', async ({ page }) => {
  await page.goto('/?v=1');
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await slider.scrollIntoViewIfNeeded(); const box = (await slider.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.623, box.y + box.height / 2, { steps: 18 });
  const during = await slider.inputValue(); expect(Number(during) % 1).not.toBe(0);
  await page.mouse.up();
  await expect.poll(async () => Math.abs(Number(await slider.inputValue()) - Math.round(Number(during)))).toBeLessThan(0.002);
  await expect(page.locator('.ib-preview-host')).toHaveAttribute('data-revision', `demo-${String(Math.round(Number(during)) + 1).padStart(2, '0')}`);
});

test('keyboard, reduced motion, and URL boundaries remain usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/?v=1');
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await slider.press('ArrowRight'); await expect(slider).toHaveAttribute('aria-valuenow', '2'); await expect(page).toHaveURL(/v=2$/);
  await slider.press('End'); await expect(slider).toHaveAttribute('aria-valuenow', '24');
  await expect.poll(() => page.locator('.demo-project').evaluate(el => parseFloat(getComputedStyle(el).borderRadius))).toBe(24);
  await slider.press('Home'); await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await scrubTo(slider, 1.5);
  await expect.poll(() => page.locator('.demo-project').evaluate(el => parseFloat(getComputedStyle(el).borderRadius))).toBe(12);
});

test('panel changes layout, resets controls, collapses sections, and restores focus', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('spinbutton', { name: 'Preview height value' }).fill('650');
  await expect(page.locator('.ib-visual')).toHaveCSS('height', '650px');
  await page.getByRole('spinbutton', { name: 'Component scale value' }).fill('120');
  await expect(page.locator('.ib-preview-scale')).toHaveCSS('transform', 'matrix(1.2, 0, 0, 1.2, 0, 0)');
  await page.getByRole('button', { name: 'Reset preview height', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Preview height value' })).toHaveValue('560');
  await page.getByRole('button', { name: 'Reset layout', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Component scale value' })).toHaveValue('100');
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Layout', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Collapse tweak panel', exact: true }).last().click();
  await expect(page.getByRole('complementary', { name: 'Tweak panel' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open tweak panel' })).toBeFocused();
});

test('presets survive reload, apply saved settings, and can be deleted', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('spinbutton', { name: 'Preview height value' }).fill('620');
  await page.getByRole('spinbutton', { name: 'Duration value' }).fill('410');
  await page.getByRole('textbox', { name: 'Preset name' }).fill('Slow study');
  await page.getByRole('button', { name: 'Save preset', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Preset saved');
  await page.reload(); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('combobox', { name: 'Saved presets' }).selectOption({ label: 'Slow study' });
  await page.getByRole('button', { name: 'Apply preset', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Preview height value' })).toHaveValue('620');
  await expect(page.getByRole('spinbutton', { name: 'Duration value' })).toHaveValue('410');
  await page.getByRole('button', { name: 'Reset all', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Duration value' })).toHaveValue('280');
  await page.getByRole('button', { name: 'Delete selected preset', exact: true }).click();
  await page.reload(); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await expect(page.getByRole('combobox', { name: 'Saved presets' }).locator('option')).toHaveCount(1);
});

test('copy values and configure spring and custom easing', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/'); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('button', { name: 'Copy preview height', exact: true }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe('560');
  await page.getByRole('button', { name: 'Spring', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Stiffness value' })).toHaveValue('400');
  await page.getByRole('spinbutton', { name: 'Damping value' }).fill('42');
  await page.getByRole('button', { name: 'Easing', exact: true }).first().click();
  await page.getByRole('button', { name: 'Easing', exact: true }).last().click();
  await page.getByRole('combobox', { name: 'Easing curve' }).selectOption('custom');
  await page.getByRole('spinbutton', { name: 'Bézier x1', exact: true }).fill('0.3');
  await page.getByRole('button', { name: 'Copy values', exact: true }).click();
  await expect.poll(async () => JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).x1).toBe(0.3);
});

test('playback can be interrupted and stops at the final iteration', async ({ page }) => {
  await page.goto('/?v=22'); await page.getByRole('button', { name: 'Play journey' }).click();
  await expect(page.getByRole('slider', { name: 'Scrub iterations' })).toHaveAttribute('aria-valuenow', '24', { timeout: 5000 });
  await expect(page.getByRole('button', { name: 'Play journey' })).toBeVisible();
  await page.getByRole('button', { name: 'Play journey' }).click();
  await expect(page.getByRole('slider', { name: 'Scrub iterations' })).toHaveAttribute('aria-valuenow', '1');
  await page.getByRole('slider', { name: 'Scrub iterations' }).press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Play journey' })).toBeVisible();
});

test('320px mobile has no overflow and validates stored preset values', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 }); await page.goto('/');
  await page.evaluate(() => localStorage.setItem('inbetween.presets.v1', '[null,{"name":"bad"},{"id":"unsafe","name":"Clamped","settings":{"previewHeight":999999,"scale":-40,"duration":"oops"}}]'));
  await page.getByRole('button', { name: 'Open tweak panel' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('combobox', { name: 'Saved presets' }).selectOption({ label: 'Clamped' });
  await page.getByRole('button', { name: 'Apply preset', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Preview height value' })).toHaveValue('900');
  await expect(page.getByRole('spinbutton', { name: 'Component scale value' })).toHaveValue('50');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test('animated end jumps and rapid arrow inputs preserve their intended destination', async ({ page }) => {
  await page.goto('/?v=1');
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await slider.press('ArrowRight'); await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '3');
  await slider.press('End'); await expect(slider).toHaveAttribute('aria-valuenow', '24');
  await expect(page).toHaveURL(/v=24$/);
  await expect.poll(async () => Number(await slider.inputValue())).toBe(23);
  await slider.press('Home'); await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await expect.poll(async () => Number(await slider.inputValue())).toBe(0);
});
