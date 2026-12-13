export class SampleAppPage {
  constructor(page) {
    this.page = page;
    this.username = page.getByPlaceholder('User Name');
    this.password = page.getByPlaceholder('********');
    this.status = page.locator('#loginstatus');
    this.loginButton = page.getByRole('button', { name: 'Log In', exact: true });
    this.logoutButton = page.getByRole('button', { name: 'Log Out', exact: true });
  }

  open() {
    return this.page.goto('/sampleapp', { waitUntil: 'domcontentloaded' });
  }

  async logIn(username, password) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  logOut() {
    return this.logoutButton.click();
  }
}
