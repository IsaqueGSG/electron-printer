const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('get-printers', async () => {
    return await mainWindow.webContents.getPrintersAsync();
});

ipcMain.handle('print-receipt', async (event, { printerName, htmlContent, paperWidth }) => {
    let win = null;
    try {
        const windowWidth = paperWidth === 58 ? 384 : 576;

        win = new BrowserWindow({
            show: false,
            width: windowWidth,
            webPreferences: { contextIsolation: true }
        });

        // Codifica o HTML de forma segura para URL
        const encodedHtml = encodeURIComponent(htmlContent);
        
        // Dispara o carregamento e aguarda a promessa nativa de navegação
        await win.loadURL(`data:text/html;charset=utf-8,${encodedHtml}`);

        // Verificação rápida e segura do DOM em vez de travar no did-finish-load
        await win.webContents.executeJavaScript(`
            new Promise((resolve) => {
                if (document.readyState === 'complete') {
                    resolve();
                } else {
                    window.addEventListener('load', resolve, { once: true });
                }
            })
        `);

        // Pequena pausa para consolidação de fontes e layout CSS
        await new Promise(r => setTimeout(r, 300));

        const options = {
            silent: true,
            printBackground: true,
            deviceName: printerName,
            margins: { marginType: 'none' },
            pageSize: {
                width: paperWidth === 58 ? 58000 : 80000,
                height: 200000
            }
        };

        return new Promise((resolve) => {
            win.webContents.print(options, (success, failureReason) => {
                setTimeout(() => {
                    if (win && !win.isDestroyed()) win.close();
                }, 1000);

                if (success) {
                    resolve({ success: true });
                } else {
                    resolve({ success: false, reason: failureReason || 'O spooler do Windows rejeitou o trabalho.' });
                }
            });
        });

    } catch (error) {
        if (win && !win.isDestroyed()) win.close();
        return { success: false, reason: error.message || 'Erro interno na impressão nativa.' };
    }
});