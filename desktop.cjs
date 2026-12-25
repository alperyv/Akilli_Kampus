const path = require('node:path')
const {app, BrowserWindow, session} = require('electron')
const {productName} = require('./package.json')
app.setName(productName)
let entry

function createPanel(hash = '') {
  const panel = new BrowserWindow({
    title: productName,
    width: 1320,
    height: 940,
    autoHideMenuBar: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  panel.webContents.on('will-navigate', event => event.preventDefault())
  panel.webContents.setWindowOpenHandler(({url}) => {
    if (url === entry || url.startsWith(entry + '#')) {
      createPanel(new URL(url).hash)
    }
    return {action: 'deny'}
  })
  panel.loadURL(entry + hash)
  panel.webContents.on('console-message', event => { if (event.level === 'error') console.error(event.message) })
}

app.whenReady().then(async () => {
  const configPath = path.join(app.getPath('userData'), 'campus-auth.json')
  entry = (await require('./api.cjs').start({ configPath })).url
  session.defaultSession.setPermissionRequestHandler((contents, permission, reply) => reply(false))
  createPanel()
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createPanel()
  })
})
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
