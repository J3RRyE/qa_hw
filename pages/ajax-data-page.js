export class AjaxDataPage {
  constructor(page) {
    this.page = page;
    this.loadButton = page.getByRole('button', { name: 'Button Triggering AJAX Request' });
    this.message = page.locator('#content').getByText('Data loaded with AJAX get request.', { exact: true });
  }

  open() {
    return this.page.goto('/ajax', { waitUntil: 'domcontentloaded' });
  }

  loadData() {
    return this.loadButton.click();
  }
}
