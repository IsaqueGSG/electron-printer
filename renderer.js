const printerSelect = document.getElementById('printerSelect');
const paperWidthSelect = document.getElementById('paperWidthSelect');
const printBtn = document.getElementById('printBtn');
const statusDiv = document.getElementById('status');

// Carregar impressoras ao iniciar
async function loadPrinters() {
    try {
        const printers = await window.electronAPI.getPrinters();
        printerSelect.innerHTML = '';

        if (printers.length === 0) {
            printerSelect.innerHTML = '<option value="">Nenhuma impressora encontrada</option>';
            return;
        }

        printers.forEach(printer => {
            const option = document.createElement('option');
            option.value = printer.name;
            option.textContent = printer.name + (printer.isDefault ? ' (Padrão)' : '');
            printerSelect.appendChild(option);
        });
    } catch (error) {
        console.error('Erro ao carregar impressoras:', error);
        statusDiv.textContent = 'Erro ao carregar lista de impressoras.';
        statusDiv.style.color = 'red';
    }
}

loadPrinters();

// Ação de imprimir com parâmetros dinâmicos
printBtn.addEventListener('click', async () => {
    const selectedPrinter = printerSelect.value;
    const selectedWidthMm = parseInt(paperWidthSelect.value); // 80 ou 58

    if (!selectedPrinter) {
        alert('Selecione uma impressora válida.');
        return;
    }

    statusDiv.textContent = 'Imprimindo...';
    statusDiv.style.color = 'blue';

    // Largura útil adaptativa baseada na escolha do usuário (desconta margens da bobina)
    const cssBodyWidth = selectedWidthMm === 80 ? '72mm' : '50mm';

    // Layout HTML dinâmico
    const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
          <meta charset="UTF-8">
          <style>
            @page {
              margin: 0;
              /* Força a impressora térmica a reconhecer o final da página e acionar a guilhotina/corte */
              size: auto; 
            }
            body {
              width: ${selectedWidthMm}mm; /* Usa 100% exato da largura escolhida (58mm ou 80mm) */
              font-family: 'Courier New', Courier, monospace;
              font-size: 11px;
              color: #000;
              margin: 0 !important;
              padding: 0 !important; /* Zero padding externo para colar nas bordas */
              page-break-after: avoid;
              page-break-before: avoid;
            }
            
            /* Garanta que os containers internos usem o espaço total */
            .header, .order-box, table, .total-container, .footer, .qr-table {
              width: 100% !important;
              box-sizing: border-box;
            }

            .center { text-align: center; }
            .bold { font-weight: bold; }
            
            .header {
              text-align: center;
              margin-bottom: 6px;
              border-bottom: 1px dashed #000;
              padding-bottom: 4px;
            }
            .store-name {
              font-size: 14px;
              font-weight: bold;
            }
            
            .order-box {
              border: 2px solid #000;
              text-align: center;
              padding: 4px;
              margin: 6px 0;
            }
            .order-number {
              font-size: 22px;
              font-weight: bold;
            }
            
            .section-title {
              font-weight: bold;
              border-bottom: 1px solid #000;
              margin-top: 8px;
              margin-bottom: 3px;
              font-size: 11px;
              text-transform: uppercase;
            }
            
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 4px;
              table-layout: fixed;
            }
            td {
              padding: 1px 0;
              vertical-align: top;
            }
            .item-qty { width: 12%; font-weight: bold; }
            .item-desc { width: 58%; }
            .item-price { width: 30%; text-align: right; }
            
            .total-container {
              font-size: 13px;
              font-weight: bold;
              border-top: 1px dashed #000;
              border-bottom: 1px dashed #000;
              padding: 4px 0;
              margin: 6px 0;
            }

            .qr-table {
              width: 100%;
              margin-top: 8px;
              border-collapse: collapse;
            }
            .qr-td {
              width: 50%;
              text-align: center;
              vertical-align: top;
              padding: 2px;
            }
            .qr-code-box {
              border: 1px solid #000;
              padding: 3px;
              display: inline-block;
              background: #fff;
            }
            
            .footer {
              text-align: center;
              margin-top: 8px;
              font-size: 10px;
              border-top: 1px dashed #000;
              padding-top: 4px;
            }
          </style>
        </head>
    <body>

      <div class="header">
        <div class="store-name">BURGER & GRILL EXPR</div>
        <div>Av. Principal, 1000 - Centro</div>
        <div>Tel: (11) 99999-9999</div>
      </div>

      <div class="order-box">
        <div style="font-size: 9px;">PEDIDO NÚMERO</div>
        <div class="order-number">#048</div>
        <div class="bold" style="font-size: 11px;">MESA 05 • CONSUMO LOCAL</div>
      </div>

      <div><strong>Data:</strong> ${new Date().toLocaleString()}</div>
      <div><strong>Cliente:</strong> João da Silva</div>

      <div class="section-title">Itens do Pedido</div>
      <table>
        <tr>
          <td class="item-qty">2x</td>
          <td class="item-desc">X-Bacon Duplo<br><span style="font-size:9px;">- Sem cebola</span></td>
          <td class="item-price">R$ 58,00</td>
        </tr>
        <tr>
          <td class="item-qty">1x</td>
          <td class="item-desc">Batata Frita Grande</td>
          <td class="item-price">R$ 28,00</td>
        </tr>
        <tr>
          <td class="item-qty">2x</td>
          <td class="item-desc">Refrigerante Lata</td>
          <td class="item-price">R$ 12,00</td>
        </tr>
      </table>

      <div class="total-container">
        TOTAL: <span style="float: right;">R$ 98,00</span>
      </div>

      <div style="font-size: 10px; margin-bottom: 4px;">
        <strong>Pagamento:</strong> Cartão de Crédito (Aprovado)
      </div>

      <div class="section-title center">Atendimento & Localização</div>
      
      <table class="qr-table">
        <tr>
          <td class="qr-td">
            <div class="qr-code-box">
              <svg viewBox="0 0 24 24" width="40" height="40">
                <path fill="#000" d="M12 2A10 10 0 0 0 2 12c0 1.77.46 3.43 1.27 4.88L2 22l5.25-1.24A9.94 9.94 0 0 0 12 22a10 10 0 0 0 10-10A10 10 0 0 0 12 2m0 18c-1.62 0-3.13-.43-4.44-1.18l-.32-.19-3.21.76.78-3.13-.21-.34A7.95 7.95 0 0 1 4 12a8 8 0 0 1 8-8 8 8 0 0 1 8 8 8 8 0 0 1-8 8m4.31-5.75c-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.17.24-.63.78-.77.94-.14.17-.28.19-.52.07-.24-.12-1.01-.37-1.93-1.19-.71-.64-1.19-1.42-1.33-1.66-.14-.24-.01-.37.1-.49.1-.1.24-.26.36-.39.12-.13.16-.22.24-.37.08-.15.04-.28-.02-.39-.06-.11-.54-1.3-.74-1.78-.2-.47-.4-.41-.54-.42h-.46c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2s.86 2.31.98 2.47c.12.17 1.7 2.6 4.12 3.64.58.25 1.03.4 1.38.51.58.19 1.11.16 1.53.1.47-.07 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28z"/>
              </svg>
            </div>
            <div style="font-size: 7px; margin-top: 2px;" class="bold">WhatsApp</div>
          </td>
          <td class="qr-td">
            <div class="qr-code-box">
              <svg viewBox="0 0 24 24" width="40" height="40">
                <path fill="#000" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/>
              </svg>
            </div>
            <div style="font-size: 7px; margin-top: 2px;" class="bold">Waze / Maps</div>
          </td>
        </tr>
      </table>

      <div class="footer">
        Obrigado pela preferência!<br>
        Volte sempre!
      </div>
    </body>
    </html>
  `;

    const result = await window.electronAPI.printReceipt({
        printerName: selectedPrinter,
        htmlContent: htmlContent,
        paperWidth: selectedWidthMm // Passa a largura escolhida dinamicamente
    });

    if (result.success) {
        statusDiv.textContent = 'Comanda impressa com sucesso!';
        statusDiv.style.color = 'green';
    } else {
        statusDiv.textContent = `Falha na impressão: ${result.reason}`;
        statusDiv.style.color = 'red';
    }
});