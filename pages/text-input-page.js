export class TextInputPage {
  constructor(page) {
    this.page = page;
    this.name = page.getByLabel('Set New Button Name');
    this.button = page.locator('#updatingButton');
  }

  open() {
    return this.page.goto('/textinput', { waitUntil: 'domcontentloaded' });
  }

  async renameButton(name) {
    await this.name.fill(name);
    await this.button.click();
  }
}
