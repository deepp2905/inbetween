import { expect, test, type Locator, type Page } from '@playwright/test';

/** Open the Project card from its gallery tile (the URL never carries drawer state) and wait for the sheet to settle. */
async function openProject(page: Page, v?: number) {
  await page.goto('/');
  await page.getByRole('button', { name: /^Project card/ }).click();
  const drawer = page.locator('.drawer');
  await expect.poll(() => drawer.evaluate(el => {
    const style = getComputedStyle(el);
    return (style.transform === 'none' || style.transform === 'matrix(1, 0, 0, 1, 0, 0)') && style.opacity === '1';
  })).toBe(true);
  // The first open per page load plays the timeline hint; let it finish before testing.
  await expect(page.locator('.drawer[data-hint]')).toHaveCount(0, { timeout: 5000 });
  if (v && v > 1) {
    const slider = page.getByRole('slider', { name: 'Scrub iterations' });
    for (let i = 1; i < v; i++) await slider.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuenow', String(v));
  }
  await expect(page).toHaveURL(/\/$/);
}

async function scrubTo(slider: Locator, value: number) {
  await slider.evaluate((node, next) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(node, String(next));
    node.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

test('minimal surface removes the old shell and starts with the panel collapsed', async ({ page }) => {
  await openProject(page);
  // Examples open at their first iteration.
  await expect(page.getByRole('slider', { name: 'Scrub iterations' })).toHaveAttribute('aria-valuenow', '1');
  await expect(page.getByRole('complementary', { name: 'Tweak panel' })).toHaveCount(0);
  await expect(page.getByText('The journey is the work.')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Compare previous' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open tweak panel' })).toBeVisible();
  await expect(page.locator('.drawer .demo-project')).toBeVisible();
});

test('fractional scrubbing interpolates actual properties without remounting', async ({ page }) => {
  await openProject(page, 1);
  const card = page.locator('.drawer .demo-project');
  await card.evaluate(el => el.setAttribute('data-continuity', 'preserved'));
  await scrubTo(page.getByRole('slider', { name: 'Scrub iterations' }), 1.5);
  await expect.poll(() => card.evaluate(el => parseFloat(getComputedStyle(el).borderRadius))).toBeCloseTo(8, 1);
  await expect(card).toHaveAttribute('data-continuity', 'preserved');
  await scrubTo(page.getByRole('slider', { name: 'Scrub iterations' }), 2.5);
  await expect.poll(() => page.locator('.drawer .demo-mark-wrap').evaluate(el => parseFloat(getComputedStyle(el).width))).toBeCloseTo(18, 1);
  await expect(card).toHaveAttribute('data-continuity', 'preserved');
});

test('real dragging follows continuously and settles to a saved iteration', async ({ page }) => {
  await openProject(page, 1);
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await slider.scrollIntoViewIfNeeded(); const box = (await slider.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.623, box.y + box.height / 2, { steps: 18 });
  const during = await slider.inputValue(); expect(Number(during) % 1).not.toBe(0);
  await page.mouse.up();
  await expect.poll(async () => Math.abs(Number(await slider.inputValue()) - Math.round(Number(during)))).toBeLessThan(0.002);
  await expect(page.locator('.drawer .ib-preview-host')).toHaveAttribute('data-iteration', `demo-${String(Math.round(Number(during)) + 1).padStart(2, '0')}`);
});

test('keyboard, reduced motion, and a fixed homepage URL remain usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await openProject(page, 1);
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await slider.press('ArrowRight'); await expect(slider).toHaveAttribute('aria-valuenow', '2'); await expect(page).toHaveURL(/\/$/);
  await slider.press('End'); await expect(slider).toHaveAttribute('aria-valuenow', '31');
  await expect.poll(() => page.locator('.drawer .demo-project').evaluate(el => parseFloat(getComputedStyle(el).borderRadius))).toBe(24);
  await slider.press('Home'); await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await scrubTo(slider, 1.5);
  await expect.poll(() => page.locator('.drawer .demo-project').evaluate(el => parseFloat(getComputedStyle(el).borderRadius))).toBe(12);
});

test('panel changes layout, resets controls, collapses sections, and restores focus', async ({ page }) => {
  // The drawer shrinks the preview to fit; give it room to reach the requested height.
  await page.setViewportSize({ width: 1280, height: 1100 });
  await openProject(page); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await page.getByRole('spinbutton', { name: 'Preview height value' }).fill('650');
  await expect(page.locator('.ib-visual')).toHaveCSS('height', '650px');
  await page.getByRole('spinbutton', { name: 'Component scale value' }).fill('120');
  await expect(page.locator('.ib-preview-scale')).toHaveCSS('transform', 'matrix(1.2, 0, 0, 1.2, 0, 0)');
  await page.getByRole('button', { name: 'Reset layout', exact: true }).click();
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
  await openProject(page); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('spinbutton', { name: 'Thickness value' }).fill('3');
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await page.getByRole('spinbutton', { name: 'Preview height value' }).fill('620');
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  await page.getByRole('textbox', { name: 'Preset name' }).fill('Slow study');
  await page.getByRole('button', { name: 'Save preset', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Preset saved');
  await openProject(page); // fresh page load await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  await page.getByRole('combobox', { name: 'Saved presets' }).selectOption({ label: 'Slow study' });
  await page.getByRole('button', { name: 'Apply preset', exact: true }).click();
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Preview height value' })).toHaveValue('620');
  await page.getByRole('button', { name: 'Bars', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Thickness value' })).toHaveValue('3');
  await expect(page.locator('.ib-ruler-tick').first()).toHaveCSS('width', '3px');
  await page.getByRole('button', { name: 'Reset all', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Thickness value' })).toHaveValue('1');
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  await page.getByRole('button', { name: 'Delete selected preset', exact: true }).click();
  await openProject(page); // fresh page load await page.getByRole('button', { name: 'Open tweak panel' }).click();
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Saved presets' }).locator('option')).toHaveCount(1);
});

test('timeline controls restyle the bars and copy their values', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openProject(page); await page.getByRole('button', { name: 'Open tweak panel' }).click();
  const tick = page.locator('.ib-ruler-tick').first();
  await page.getByRole('spinbutton', { name: 'Max height value' }).fill('100');
  await expect(tick).toHaveCSS('height', '100px');
  await page.getByRole('spinbutton', { name: 'Thickness value' }).fill('4');
  await expect(tick).toHaveCSS('width', '4px');
  const before = (await page.locator('.ib-timeline').boundingBox())!.width;
  await page.getByRole('spinbutton', { name: 'Bars per version value' }).fill('2');
  await expect(page.locator('.ib-ruler-tick')).toHaveCount(47);
  await page.getByRole('spinbutton', { name: 'Spacing value' }).fill('1');
  await expect.poll(async () => (await page.locator('.ib-timeline').boundingBox())!.width).toBeLessThan(before);
  await page.getByRole('button', { name: 'Copy bars values', exact: true }).click();
  await expect.poll(async () => JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).maxBarHeight).toBe(100);
  await page.getByRole('button', { name: 'Timeline', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Iteration labels' }).uncheck();
  await expect(page.locator('.ib-ruler-labels')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset all', exact: true }).click();
  await expect(page.locator('.ib-ruler-tick')).toHaveCount(185);
  await expect(page.locator('.ib-ruler-labels')).toHaveCount(1);
});

test('playback can be interrupted and stops at the final iteration', async ({ page }) => {
  await openProject(page, 22); await page.getByRole('button', { name: 'Play timeline' }).click();
  await expect(page.getByRole('slider', { name: 'Scrub iterations' })).toHaveAttribute('aria-valuenow', '31', { timeout: 5000 });
  await expect(page.getByRole('button', { name: 'Play timeline' })).toBeVisible();
  await page.getByRole('button', { name: 'Play timeline' }).click();
  await expect(page.getByRole('slider', { name: 'Scrub iterations' })).toHaveAttribute('aria-valuenow', '1');
  await page.getByRole('slider', { name: 'Scrub iterations' }).press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Play timeline' })).toBeVisible();
});

test('320px mobile has no overflow and validates stored preset values', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 }); await openProject(page);
  await page.evaluate(() => localStorage.setItem('inbetween.presets.v1', '[null,{"name":"bad"},{"id":"unsafe","name":"Clamped","settings":{"previewHeight":999999,"scale":-40,"duration":"oops"}}]'));
  await page.getByRole('button', { name: 'Open tweak panel' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Presets', exact: true }).click();
  await page.getByRole('combobox', { name: 'Saved presets' }).selectOption({ label: 'Clamped' });
  await page.getByRole('button', { name: 'Apply preset', exact: true }).click();
  await page.getByRole('button', { name: 'Layout', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Preview height value' })).toHaveValue('900');
  await expect(page.getByRole('spinbutton', { name: 'Component scale value' })).toHaveValue('50');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test('animated end jumps and rapid arrow inputs preserve their intended destination', async ({ page }) => {
  await openProject(page, 1);
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await slider.press('ArrowRight'); await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '3');
  await slider.press('End'); await expect(slider).toHaveAttribute('aria-valuenow', '31');
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(async () => Number(await slider.inputValue())).toBe(23);
  await slider.press('Home'); await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await expect.poll(async () => Number(await slider.inputValue())).toBe(0);
});


test('keyboard navigation settles synchronously', async ({ page }) => {
  await openProject(page, 1);
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  const positions = await slider.evaluate(node => {
    const result: string[] = [];
    for (const key of ['ArrowRight', 'ArrowRight', 'End', 'Home', 'PageUp']) {
      node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      result.push((node as HTMLInputElement).value);
    }
    return result;
  });
  expect(positions).toEqual(['1', '2', '23', '0', '5']);
});

test('escape closes the panel and restores focus to the toggle', async ({ page }) => {
  await openProject(page);
  await page.getByRole('button', { name: 'Open tweak panel' }).press('Enter');
  await expect(page.getByRole('complementary', { name: 'Tweak panel' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('complementary', { name: 'Tweak panel' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open tweak panel' })).toBeFocused();
});


test('dense ruler bars show and navigate to their nearest saved version', async ({ page }) => {
  await openProject(page, 1);
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  const track = page.locator('.ib-ticks');
  const ticks = page.locator('.ib-ruler-tick');
  // The project card uses 5 bars per version: 23 gaps × 5 + 1 = 116 bars.
  await expect(ticks).toHaveCount(116);
  const box = (await track.boundingBox())!;
  for (let i = 0; i < 116; i++) {
    await page.mouse.move(box.x + box.width * i / 115, box.y + 40);
    await expect(page.getByRole('tooltip')).toHaveText(`Iteration ${Math.round(i / 5) + 1}`);
  }
  await page.mouse.down();
  expect(Number(await slider.inputValue())).toBe(0);
  await page.mouse.up();
  await expect.poll(async () => Number(await slider.inputValue())).toBe(23);
  await expect(page).toHaveURL(/\/$/);
  // The 77th decorative bar sits between versions and maps to the nearest, iteration 16, not a fractional iteration.
  await page.mouse.move(box.x + box.width * 76 / 115, box.y + 40);
  await expect(page.getByRole('tooltip')).toHaveText('Iteration 16');
  await page.mouse.click(box.x + box.width * 76 / 115, box.y + 40);
  await expect.poll(async () => Number(await slider.inputValue())).toBe(15);
  await expect(page).toHaveURL(/\/$/);
  await page.mouse.move(0, 0);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('longer travel takes modestly longer and the card morphs throughout', async ({ page }) => {
  // A fake clock drives rAF and performance.now, so durations reflect the animation's schedule, not frame jitter.
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: /^Project card/ }).click();
  // Drawer slide (500ms) plus the first-open hint (1200ms).
  await page.clock.runFor(2500);
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000);
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  const durations: number[] = [];
  for (const target of [11, 23]) {
    await slider.press('Home');
    await slider.evaluate((node, target) => {
      (window as any).travel = null;
      node.addEventListener('pointerup', () => {
        const start = performance.now();
        const samples: { value: number; radius: number; cover: number; middleDescription: number }[] = [];
        function frame() {
          const value = Number((node as HTMLInputElement).value);
          const card = document.querySelector('.drawer .ib-preview-host')!.shadowRoot!.querySelector('.demo-project')!;
          samples.push({ value, radius: parseFloat(getComputedStyle(card).borderRadius),
            cover: parseFloat(getComputedStyle(card.querySelector('.demo-cover')!).opacity),
            middleDescription: parseFloat(getComputedStyle(card.querySelectorAll('.demo-description p')[1]).opacity),
          });
          if (Math.abs(value - target) < 0.00001) (window as any).travel = { elapsed: performance.now() - start, samples };
          else requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }, { once: true });
    }, target);
    const box = (await page.locator('.ib-ticks').boundingBox())!;
    await page.mouse.click(box.x + box.width * target / 23, box.y + 40);
    for (let elapsed = 0; elapsed < 2000 && !(await page.evaluate(() => (window as any).travel !== null)); elapsed += 16) await page.clock.runFor(16);
    expect(await page.evaluate(() => (window as any).travel !== null)).toBe(true);
    const travel = await page.evaluate(() => (window as any).travel);
    durations.push(travel.elapsed);
    // Cover exists only in intervening experiments: direct clicks must never flash it.
    expect(travel.samples.every((sample: any) => sample.cover === 0)).toBe(true);
    if (target === 23) expect(travel.samples.every((sample: any) => sample.middleDescription === 0)).toBe(true);
    expect(travel.samples.some((sample: any) => sample.value > 0 && sample.value < target)).toBe(true);
    expect(new Set(travel.samples.map((sample: any) => sample.radius)).size).toBeGreaterThan(3);
    await expect(slider).toHaveAttribute('aria-valuenow', String(target + 1));
  }
  expect(durations[1]).toBeGreaterThan(durations[0]);
  expect(durations[1] / durations[0]).toBeLessThan(1.3);
});


test('tweak controls show units while idle and keep section actions and footer accessible', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1280, height: 600 });
  await openProject(page);
  await page.getByRole('button', { name: 'Open tweak panel' }).click();
  const panel = page.getByRole('complementary', { name: 'Tweak panel' });
  for (const [label, unit] of [['Spacing', 'px'], ['Resting height', '%']]) {
    const input = page.getByRole('spinbutton', { name: `${label} value` });
    const suffix = input.locator('..').locator('span');
    await input.blur();
    await expect(suffix).toHaveText(unit);
    await expect(suffix).toBeVisible();
    await input.focus();
    await expect(suffix).toBeHidden();
    await expect(input).toHaveCSS('outline-style', 'none');
    await input.blur();
    await expect(suffix).toBeVisible();
  }
  await expect(page.getByRole('slider', { name: 'Thickness', exact: true })).toHaveCSS('cursor', 'grab');
  await expect(panel.locator('.ib-section-toggle[aria-expanded=true]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Swell', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Bars', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(panel.getByRole('button', { name: /^Copy/, includeHidden: true })).toHaveCount(5);
  const footer = (await page.locator('.ib-tweak-footer').boundingBox())!;
  expect(footer.y + footer.height).toBeLessThanOrEqual(600);
  const copySwell = page.getByRole('button', { name: 'Copy swell values' });
  await copySwell.click();
  await expect(copySwell.locator('.tabler-icon-check')).toBeVisible();
  await page.getByRole('button', { name: 'Reset swell', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('Values reset');
});


test('autoplay glides at a steady speed across iteration boundaries without pauses', async ({ page }) => {
  await openProject(page, 1);
  await page.getByRole('button', { name: 'Play timeline' }).click();
  const samples = await page.getByRole('slider', { name: 'Scrub iterations' }).evaluate(node => new Promise<{ t: number; value: number }[]>(resolve => {
    const start = performance.now();
    const samples: { t: number; value: number }[] = [];
    function frame() {
      const t = performance.now() - start;
      samples.push({ t, value: Number((node as HTMLInputElement).value) });
      if (t >= 2300) resolve(samples);
      else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }));
  const start = samples[0];
  // Default 1× plays two iterations per second.
  expect(samples.at(-1)!.value - start.value).toBeGreaterThan(4.2);
  // A single linear sweep stays on the same line, including across integer iterations.
  for (const sample of samples) {
    expect(Math.abs(sample.value - start.value - (sample.t - start.t) * 2 / 1000)).toBeLessThan(0.18);
  }
  await page.getByRole('button', { name: 'Pause timeline' }).click();
  await expect(page.getByRole('button', { name: 'Play timeline' })).toBeVisible();
});


test('opening and closing the panel does not animate', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openProject(page);
  await page.getByRole('button', { name: 'Open tweak panel' }).click();
  // Measured synchronously after the click: an entrance animation would still be mid-fade here.
  expect(await page.locator('.drawer-panel').evaluate(el => getComputedStyle(el).opacity)).toBe('1');
  await page.getByRole('button', { name: 'Collapse tweak panel', exact: true }).last().click();
  await expect(page.getByRole('complementary', { name: 'Tweak panel' })).toHaveCount(0);
});


test('first open per page load hints the timeline forward and back without moving the preview or URL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Project card/ }).click();
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  const samples = await slider.evaluate(node => new Promise<{ value: number; iteration: string | null }[]>(resolve => {
    const values: { value: number; iteration: string | null }[] = []; const start = performance.now();
    (function frame() {
      values.push({ value: Number((node as HTMLInputElement).value), iteration: document.querySelector('.drawer .ib-preview-host')?.getAttribute('data-iteration') ?? null });
      if (performance.now() - start > 2400) resolve(values); else requestAnimationFrame(frame);
    })();
  }));
  // Starts while the drawer is still opening and finishes within the 1.6s (800ms each way) hint.
  expect(samples.filter(sample => sample.value > 0.05).length).toBeGreaterThan(0);
  expect(samples.findIndex(sample => sample.value > 0.05)).toBeLessThan(30);
  // Only the timeline moves: the preview stays on the first iteration throughout.
  expect(new Set(samples.map(sample => sample.iteration))).toEqual(new Set(['demo-01']));
  // Scrubs to version 8 (7 iterations forward) and comes back to version 1.
  expect(Math.max(...samples.map(sample => sample.value))).toBeCloseTo(7, 1);
  expect(samples.at(-1)!.value).toBe(0);
  await expect(slider).toHaveAttribute('aria-valuenow', '1');
  await expect(page).toHaveURL(/\/$/);
  // A second open in the same visit does not replay it.
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: /^Train ticket/ }).click();
  await expect(page.locator('.drawer[data-hint]')).toHaveCount(0);
  await page.waitForTimeout(1500);
  expect(Number(await slider.inputValue())).toBe(0);
});

test('touching the timeline during the hint hands control over immediately', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Project card/ }).click();
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await expect.poll(async () => Number(await slider.inputValue())).toBeGreaterThan(1.5);
  await slider.press('ArrowRight');
  await expect(page.locator('.drawer[data-hint]')).toHaveCount(0);
  const settled = Number(await slider.inputValue());
  await page.waitForTimeout(900);
  expect(Number(await slider.inputValue())).toBe(settled);
  expect(settled).toBeGreaterThan(1);
});

test('reduced motion skips the hint', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: /^Project card/ }).click();
  const slider = page.getByRole('slider', { name: 'Scrub iterations' });
  await expect(page.locator('.drawer[data-hint]')).toHaveCount(0);
  await page.waitForTimeout(1500);
  expect(Number(await slider.inputValue())).toBe(0);
});
