import { expect, test } from '@playwright/test';
import { AjaxDataPage } from '../pages/ajax-data-page.js';
import { SampleAppPage } from '../pages/sample-app-page.js';
import { TextInputPage } from '../pages/text-input-page.js';

test('Text Input: кнопка получает новое имя', async ({ page }) => {
  const demo = new TextInputPage(page);
  const name = 'Save draft';

  await demo.open();
  await demo.renameButton(name);

  await expect(demo.button).toHaveText(name);
});

test('AJAX Data: после запроса появляется сообщение', async ({ page }) => {
  const demo = new AjaxDataPage(page);

  await demo.open();
  await expect(demo.message).toBeHidden();
  await demo.loadData();

  await expect(demo.message).toBeVisible({ timeout: 30_000 });
  await demo.message.click();
});

test('Sample App: вход и выход', async ({ page }) => {
  const demo = new SampleAppPage(page);
  const username = 'pizza-tester';

  await demo.open();
  await expect(demo.status).toHaveText('User logged out.');

  await demo.logIn(username, 'pwd');
  await expect(demo.status).toHaveText(`Welcome, ${username}!`);
  await expect(demo.logoutButton).toBeVisible();

  await demo.logOut();
  await expect(demo.status).toHaveText('User logged out.');
  await expect(demo.loginButton).toBeVisible();
});
