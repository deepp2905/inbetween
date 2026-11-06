import { expect, test } from '@playwright/test';

test('turning points change the isolated preview and the decision together', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('slider', { name:'Scrub iterations' })).toHaveAttribute('aria-valuenow','24');
  await page.getByRole('button', { name:/A wrong turn/ }).click();
  await expect(page.getByRole('heading', { name:'More personality. Less clarity.' })).toBeVisible();
  await expect(page.locator('.ib-preview-host')).toHaveAttribute('data-revision','demo-08');
  await expect(page.locator('.demo-cover')).toBeVisible();
  await page.getByRole('button', { name:/The rethink/ }).click();
  await expect(page.locator('.demo-cover')).toHaveCount(0);
  await expect(page.getByRole('heading', { name:'Help me return to my work.' })).toBeVisible();
});

test('keyboard steps are discrete, bounded, and reflected in the URL', async ({ page }) => {
  await page.goto('/?v=1');
  const slider=page.getByRole('slider');
  await slider.focus();await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow','2');
  await expect(page).toHaveURL(/v=2$/);
  await slider.press('End');await expect(slider).toHaveAttribute('aria-valuenow','24');
  await expect(page.getByRole('button', {name:'Next iteration',exact:true})).toBeDisabled();
  await slider.press('Home');await expect(slider).toHaveAttribute('aria-valuenow','1');
  await expect(page.getByRole('button', {name:'Previous iteration',exact:true})).toBeDisabled();
});

test('dragging shows live versions, settles on release, and comparison shows adjacent snapshots', async ({ page }) => {
  await page.goto('/?v=1');
  const slider=page.getByRole('slider');await slider.scrollIntoViewIfNeeded();const box=(await slider.boundingBox())!;
  await page.mouse.move(box.x+10,box.y+box.height/2);await page.mouse.down();
  await page.mouse.move(box.x+box.width*.62,box.y+box.height/2,{steps:16});
  await expect(page.getByText('Scrubbing · release to reflect')).toBeVisible();
  await page.mouse.up();
  await expect(page.getByText('Scrubbing · release to reflect')).toHaveCount(0);
  const current=Number(await slider.getAttribute('aria-valuenow'));
  expect(current).toBeGreaterThan(10);expect(current).toBeLessThan(18);
  await page.getByRole('button', {name:'Compare previous'}).click();
  await expect(page.locator('.ib-preview-host')).toHaveCount(2);
  const ids=await page.locator('.ib-preview-host').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-revision')));
  expect(ids).toEqual([`demo-${String(current-1).padStart(2,'0')}`,`demo-${String(current).padStart(2,'0')}`]);
});

test('playback can be interrupted by scrubbing and stops at the last frame', async ({page})=>{
  await page.goto('/?v=22');
  await page.getByRole('button',{name:'Play journey'}).click();
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow','24',{timeout:5000});
  await expect(page.getByRole('button',{name:'Play journey'})).toBeVisible();
  await page.getByRole('button',{name:'Play journey'}).click();
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow','1');
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.getByRole('button',{name:'Play journey'})).toBeVisible();
});

test('usage dialog supports Escape and mobile does not overflow', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?v=8');
  await expect(page.getByRole('heading',{name:'More personality. Less clarity.'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.getByRole('button',{name:'Build with it'}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('slider').press('Home');await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow','1');
});
